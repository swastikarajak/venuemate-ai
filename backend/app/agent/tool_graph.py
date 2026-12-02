import json
import logging
import time
from typing import Annotated, Any, Dict, List, Literal, Optional
from typing_extensions import TypedDict

from langchain_core.messages import AIMessage, BaseMessage, SystemMessage, ToolMessage
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages

from app.agent.prompts import SUPERVISOR_SYSTEM_PROMPT
from app.agent.tools.planning_tools import PLANNING_TOOLS, PLANNING_TOOLS_BY_NAME
from app.services.ai_provider import BaseLLMProvider, get_llm_provider

logger = logging.getLogger(__name__)
MAX_AGENT_STEPS = 5


class ToolAgentState(TypedDict):
    messages: Annotated[List[BaseMessage], add_messages]
    thread_id: str
    user_id: str
    event_specs: Dict[str, Any]
    candidate_venues: List[Dict[str, Any]]
    budget_scenarios: Optional[List[Dict[str, Any]]]
    recommended_vendors: Optional[List[Dict[str, Any]]]
    active_quote: Optional[Dict[str, Any]]
    tool_events: List[Dict[str, Any]]
    step_count: int


def _summarize_tool_output(tool_name: str, data: Any) -> str:
    if isinstance(data, dict):
        if data.get("error"):
            return f"Handled notice: {str(data['error'])[:120]}"
        if tool_name == "search_locations":
            return f"Found {data.get('total', len(data.get('suggestions', [])))} location matches"
        if tool_name == "search_real_venues":
            v_cnt = len(data.get("verified_venues", []))
            g_cnt = len(data.get("google_places_venues", []))
            return f"Retrieved {v_cnt} Eventora Verified + {g_cnt} Google Places venues"
        if tool_name == "calculate_event_budget":
            return f"Computed {len(data.get('scenarios', []))} INR budget scenarios"
        if tool_name == "search_vendors":
            return f"Found {len(data.get('vendors', []))} verified vendor partners"
        if tool_name == "compare_venues":
            return f"Compared {data.get('compared_count', 0)} venues"
        if tool_name == "check_venue_availability":
            return str(data.get("availability_status") or f"Checked {data.get('slots_checked', 0)} slots")
        if tool_name == "generate_event_blueprint":
            return f"Generated {data.get('event_type', 'event')} operational blueprint"
    return "Completed"


def build_tool_calling_agent_graph(provider: Optional[BaseLLMProvider] = None):
    """
    Constructs a LangGraph ReAct tool-calling workflow bounded to MAX_AGENT_STEPS.
    All tool invocations are read-only / advisory / deterministic calculations;
    booking transactions remain strictly gated behind explicit human confirmation.
    """

    async def agent_node(state: ToolAgentState) -> Dict[str, Any]:
        active_provider = provider or get_llm_provider()
        llm_with_tools = active_provider.get_chat_model(tools=PLANNING_TOOLS, temperature=0.3)

        specs_json = json.dumps(state.get("event_specs") or {}, ensure_ascii=False)
        sys_msg = SystemMessage(
            content=(
                f"{SUPERVISOR_SYSTEM_PROMPT}\n\n"
                f"Known Structured Event Requirements: {specs_json}"
            )
        )
        step = state.get("step_count", 0)
        # Filter out prior SystemMessages before prepending fresh prompt
        conv_msgs = [m for m in state["messages"] if not isinstance(m, SystemMessage)]
        response = await llm_with_tools.ainvoke([sys_msg, *conv_msgs])
        return {"messages": [response], "step_count": step + 1}

    async def tools_node(state: ToolAgentState) -> Dict[str, Any]:
        last_msg = state["messages"][-1]
        tool_calls = getattr(last_msg, "tool_calls", None) or []

        tool_messages: List[ToolMessage] = []
        new_events = list(state.get("tool_events") or [])
        candidates = list(state.get("candidate_venues") or [])
        budget_scenarios = state.get("budget_scenarios")
        rec_vendors = state.get("recommended_vendors")
        active_quote = state.get("active_quote")

        for tc in tool_calls:
            t_name = tc.get("name", "")
            t_args = tc.get("args") or {}
            t_id = tc.get("id") or t_name

            tool_fn = PLANNING_TOOLS_BY_NAME.get(t_name)
            if not tool_fn:
                err_payload = {"error": f"Unauthorized or unknown tool '{t_name}'."}
                new_events.append({
                    "tool_name": t_name,
                    "status": "error",
                    "summary": err_payload["error"],
                    "duration_ms": 0,
                })
                tool_messages.append(
                    ToolMessage(content=json.dumps(err_payload), tool_call_id=t_id, name=t_name)
                )
                continue

            started = time.monotonic()
            try:
                result = await tool_fn.ainvoke(t_args)
                elapsed_ms = int((time.monotonic() - started) * 1000)

                # Extract structured UI artifacts from real backend tool outputs
                if isinstance(result, dict):
                    if t_name == "search_real_venues":
                        combined = (result.get("verified_venues") or []) + (result.get("google_places_venues") or [])
                        if combined:
                            candidates = combined[:6]
                    elif t_name == "calculate_event_budget" and result.get("scenarios"):
                        budget_scenarios = result["scenarios"]
                    elif t_name == "search_vendors" and result.get("vendors"):
                        rec_vendors = result["vendors"]
                    elif t_name == "check_venue_availability" and isinstance(result.get("quote"), dict) and "total_amount" in result["quote"]:
                        active_quote = result["quote"]

                summary = _summarize_tool_output(t_name, result)
                new_events.append({
                    "tool_name": t_name,
                    "status": "completed",
                    "summary": summary,
                    "duration_ms": elapsed_ms,
                    "input_summary": json.dumps(t_args, default=str)[:300],
                })
                tool_messages.append(
                    ToolMessage(
                        content=json.dumps(result, default=str, ensure_ascii=False),
                        tool_call_id=t_id,
                        name=t_name,
                    )
                )
            except Exception as exc:
                elapsed_ms = int((time.monotonic() - started) * 1000)
                logger.warning("Tool '%s' failed: %s", t_name, exc)
                err_payload = {"error": f"Tool execution error: {str(exc)[:180]}"}
                new_events.append({
                    "tool_name": t_name,
                    "status": "error",
                    "summary": err_payload["error"],
                    "duration_ms": elapsed_ms,
                })
                tool_messages.append(
                    ToolMessage(content=json.dumps(err_payload), tool_call_id=t_id, name=t_name)
                )

        return {
            "messages": tool_messages,
            "tool_events": new_events,
            "candidate_venues": candidates,
            "budget_scenarios": budget_scenarios,
            "recommended_vendors": rec_vendors,
            "active_quote": active_quote,
        }

    def should_continue(state: ToolAgentState) -> Literal["tools", "__end__"]:
        last_msg = state["messages"][-1]
        tool_calls = getattr(last_msg, "tool_calls", None)
        if tool_calls and state.get("step_count", 0) < MAX_AGENT_STEPS:
            return "tools"
        return END

    builder = StateGraph(ToolAgentState)
    builder.add_node("agent", agent_node)
    builder.add_node("tools", tools_node)
    builder.add_edge(START, "agent")
    builder.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    builder.add_edge("tools", "agent")
    return builder.compile()
