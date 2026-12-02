import React, { useState, useEffect, useRef, useCallback } from 'react';
import type {
  ChatMessage,
  CandidateVenueSummary,
  ConversationThreadSummary,
  ToolEventSummary,
} from '../../types/agent';
import {
  sendChatMessage,
  resumeChatWithApproval,
  sendAIChatStream,
  fetchConversations,
  fetchConversationDetail,
  deleteConversation,
} from '../../api/chat';
import { ReasoningBadge } from './ReasoningBadge';
import { ChatVenueCard } from './ChatVenueCard';
import { HumanApprovalCard } from './HumanApprovalCard';
import { BookingReceiptCard } from './BookingReceiptCard';
import { useEventTheme } from '../../theme/ThemeContext';
import type { EventCategory } from '../../theme/types';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Plus,
  MessageSquare,
  AlertCircle,
  Trash2,
  Cpu,
  Heart,
  Briefcase,
  PartyPopper,
  Star,
  TrendingDown,
  Calculator,
  Store,
  Wrench,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';

interface ChatInterfaceProps {
  initialQuery?: string;
  onClearInitialQuery?: () => void;
}

const INDIAN_QUICK_PROMPTS = [
  {
    category: 'hackathon' as EventCategory,
    label: 'Hackathon in Indore',
    icon: Cpu,
    prompt:
      'I need to organize a 24-hour tech hackathon in Indore for 150 students. My budget is ₹1,20,000 and I need gigabit Wi-Fi, catering, and projectors.',
  },
  {
    category: 'wedding' as EventCategory,
    label: 'Wedding Budget & Venues',
    icon: Heart,
    prompt:
      'Plan a 250-guest wedding in Bhopal with a ₹5,00,000 budget. Recommend venues, budget allocation, and verified caterers.',
  },
  {
    category: 'corporate' as EventCategory,
    label: 'Corporate Summit in Delhi',
    icon: Briefcase,
    prompt:
      'Search conference venues and hotels in New Delhi for a 200-delegate corporate summit and generate an event blueprint.',
  },
  {
    category: 'birthday' as EventCategory,
    label: 'Outdoor Event Advice',
    icon: PartyPopper,
    prompt:
      'What are the most important things to plan for an outdoor winter evening celebration in India for 100 guests?',
  },
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'agent',
  content:
    'Namaste! Welcome to **Eventora AI Concierge**.\n\nI am connected to our live **Gemini + LangGraph Tool-Calling Engine**, Google Places venue discovery, deterministic INR budget optimizer, and Indian vendor marketplace.\n\nAsk me real-world event planning questions, compare venues, optimize a budget, or find hotels and banquet halls anywhere in India.',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

function isExplicitHitlBookingCommand(text: string): boolean {
  const tl = text.toLowerCase();
  const hasBookVerb = /\b(book|reserve|confirm reservation|draft booking)\b/.test(tl);
  const hasTimeWindow = /\b\d{1,2}:\d{2}\s*(?:to|-|until)\s*\d{1,2}:\d{2}\b/.test(tl);
  const hasDate = /\b\d{4}-\d{2}-\d{2}\b/.test(tl);
  return hasBookVerb && hasTimeWindow && hasDate;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  initialQuery,
  onClearInitialQuery,
}) => {
  const { theme, setCategory, activeCategory } = useEventTheme();

  const [threadId, setThreadId] = useState<string>(
    () => `thread_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
  );
  const [threads, setThreads] = useState<ConversationThreadSummary[]>([]);
  const [isLoadingThreads, setIsLoadingThreads] = useState<boolean>(false);
  const [eventSpecs, setEventSpecs] = useState<Record<string, any>>({});

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [reasoningStatus, setReasoningStatus] = useState<
    'thinking' | 'searching' | 'quoting' | 'approval_required' | 'confirmed' | 'idle'
  >('idle');
  const [reasoningLabel, setReasoningLabel] = useState<string | undefined>(undefined);
  const [liveToolEvents, setLiveToolEvents] = useState<ToolEventSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, reasoningStatus, liveToolEvents]);

  const loadThreads = useCallback(async () => {
    setIsLoadingThreads(true);
    try {
      const list = await fetchConversations();
      setThreads(list);
    } catch {
      // Non-blocking if backend offline
    } finally {
      setIsLoadingThreads(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (initialQuery) {
      setInputText(initialQuery);
      if (onClearInitialQuery) {
        onClearInitialQuery();
      }
    }
  }, [initialQuery, onClearInitialQuery]);

  const handleNewConversation = () => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
    }
    const newId = `thread_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    setThreadId(newId);
    setEventSpecs({});
    setLiveToolEvents([]);
    setMessages([
      {
        ...WELCOME_MESSAGE,
        id: `welcome_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setError(null);
    setReasoningStatus('idle');
    setIsProcessing(false);
  };

  const handleLoadThread = async (selectedThreadId: string) => {
    if (isProcessing) return;
    setError(null);
    try {
      const detail = await fetchConversationDetail(selectedThreadId);
      setThreadId(detail.id);
      setEventSpecs(detail.event_specs || {});
      setLiveToolEvents([]);

      if (detail.messages.length === 0) {
        setMessages([WELCOME_MESSAGE]);
      } else {
        const mapped: ChatMessage[] = detail.messages.map((m) => {
          const meta = m.metadata_json || {};
          return {
            id: m.id,
            sender: m.role === 'user' ? 'user' : 'agent',
            content: m.content,
            timestamp: new Date(m.created_at).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            candidateVenues: meta.candidate_venues || undefined,
            budgetScenarios: meta.budget_scenarios || undefined,
            recommendedVendors: meta.recommended_vendors || undefined,
            activeQuote: meta.active_quote || undefined,
            toolEvents: meta.tool_events || undefined,
          };
        });
        setMessages(mapped);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load conversation history.');
    }
  };

  const handleDeleteThread = async (e: React.MouseEvent, targetId: string) => {
    e.stopPropagation();
    try {
      await deleteConversation(targetId);
      setThreads((prev) => prev.filter((t) => t.id !== targetId));
      if (targetId === threadId) {
        handleNewConversation();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete conversation.');
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isProcessing) return;

    setInputText('');
    setError(null);
    setLiveToolEvents([]);

    const textLower = text.toLowerCase();
    if (textLower.includes('hackathon') || textLower.includes('coding') || textLower.includes('tech')) {
      setCategory('hackathon');
    } else if (textLower.includes('wedding') || textLower.includes('mandap') || textLower.includes('shaadi')) {
      setCategory('wedding');
    } else if (textLower.includes('corporate') || textLower.includes('summit') || textLower.includes('conclave')) {
      setCategory('corporate');
    } else if (textLower.includes('birthday') || textLower.includes('celebration') || textLower.includes('party')) {
      setCategory('birthday');
    }

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    // Preserve explicit HITL booking reservation workflow when exact booking slot/date/hours requested
    if (isExplicitHitlBookingCommand(text)) {
      setReasoningStatus('quoting');
      setReasoningLabel('Preparing Deterministic Quote & Human Approval Draft...');
      try {
        const response = await sendChatMessage({
          message: text,
          thread_id: threadId,
        });
        setReasoningStatus(response.approval_required ? 'approval_required' : 'idle');
        setReasoningLabel(
          response.approval_required ? 'Human Verification Required for Database Lock' : undefined
        );
        const agentMsg: ChatMessage = {
          id: `agent_${Date.now()}`,
          sender: 'agent',
          content: response.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          candidateVenues: response.candidate_venues,
          approvalRequired: response.approval_required,
          draftBooking: response.draft_booking || undefined,
          activeQuote: response.active_quote || undefined,
          budgetScenarios: (response.budget_scenarios as any) || undefined,
          recommendedVendors: (response.recommended_vendors as any) || undefined,
        };
        setMessages((prev) => [...prev, agentMsg]);
      } catch (err: any) {
        setError(err.message || 'Booking draft preparation failed.');
        setReasoningStatus('idle');
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    // Live LangGraph Tool-Calling SSE Stream
    const streamMsgId = `agent_stream_${Date.now()}`;
    setReasoningStatus('thinking');
    setReasoningLabel('Connecting to Live AI Concierge...');

    const placeholderMsg: ChatMessage = {
      id: streamMsgId,
      sender: 'agent',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true,
    };
    setMessages((prev) => [...prev, placeholderMsg]);

    const controller = new AbortController();
    streamAbortRef.current = controller;

    try {
      await sendAIChatStream(
        {
          message: text,
          thread_id: threadId,
          event_type: activeCategory !== 'default' ? activeCategory : undefined,
        },
        {
          signal: controller.signal,
          onStatus: (st) => {
            setReasoningStatus('thinking');
            setReasoningLabel(`LangGraph Orchestrator (${st.provider || 'Gemini'}) active...`);
          },
          onToolEvent: (ev) => {
            setReasoningStatus('searching');
            setReasoningLabel(
              ev.status === 'started'
                ? `Executing tool: ${ev.tool_name}...`
                : `Tool ${ev.tool_name}: ${ev.summary || ev.status}`
            );
            setLiveToolEvents((prev) => {
              const existingIdx = prev.findIndex(
                (item) => item.tool_name === ev.tool_name && item.status === 'started'
              );
              if (ev.status !== 'started' && existingIdx >= 0) {
                const next = [...prev];
                next[existingIdx] = ev;
                return next;
              }
              return [...prev, ev];
            });
          },
          onDelta: (deltaText) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId ? { ...m, content: m.content + deltaText } : m
              )
            );
          },
          onDone: (finalPayload) => {
            setEventSpecs(finalPayload.event_specs || {});
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId
                  ? {
                    ...m,
                    content: finalPayload.reply,
                    isStreaming: false,
                    candidateVenues: finalPayload.candidate_venues,
                    budgetScenarios: (finalPayload.budget_scenarios as any) || undefined,
                    recommendedVendors: (finalPayload.recommended_vendors as any) || undefined,
                    activeQuote: finalPayload.active_quote || undefined,
                    toolEvents: finalPayload.tool_events,
                    clarificationQuestions: finalPayload.clarification_questions,
                  }
                  : m
              )
            );
            setReasoningStatus('idle');
            setReasoningLabel(undefined);
            loadThreads();
          },
          onError: (errMsg) => {
            setError(errMsg);
            setMessages((prev) => prev.filter((m) => m.id !== streamMsgId || m.content.length > 0));
            setReasoningStatus('idle');
          },
        }
      );
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'AI Concierge encountered an error communicating with backend');
        setMessages((prev) => prev.filter((m) => m.id !== streamMsgId || m.content.length > 0));
      }
      setReasoningStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApprovalResume = async (approved: boolean, feedback: string) => {
    setIsProcessing(true);
    setReasoningStatus('quoting');
    setReasoningLabel(
      approved ? 'ACID Transaction Commit in Progress...' : 'Processing Rejection Feedback...'
    );

    try {
      const response = await resumeChatWithApproval(threadId, {
        decision: approved ? 'approved' : 'rejected',
        notes: feedback,
      });

      const followUpMsg: ChatMessage = {
        id: `agent_resume_${Date.now()}`,
        sender: 'agent',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        draftBooking: response.confirmed_booking || response.draft_booking || undefined,
      };

      setMessages((prev) => [...prev, followUpMsg]);

      if (approved && response.confirmed_booking) {
        setReasoningStatus('confirmed');
        setReasoningLabel('Reservation Finalized & Slot Locked in Database');
      } else {
        setReasoningStatus('idle');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to resume workflow after approval decision');
      setReasoningStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  const specChips = [
    eventSpecs.event_type && `Event: ${eventSpecs.event_type}`,
    (eventSpecs.locality || eventSpecs.city) &&
    `Location: ${[eventSpecs.locality, eventSpecs.city].filter(Boolean).join(', ')}`,
    eventSpecs.guest_count && `Guests: ${eventSpecs.guest_count}`,
    eventSpecs.budget_max && `Budget: ₹${Number(eventSpecs.budget_max).toLocaleString('en-IN')}`,
    eventSpecs.booking_date && `Date: ${eventSpecs.booking_date}`,
  ].filter(Boolean) as string[];

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="rounded-3xl border overflow-hidden max-w-7xl mx-auto flex flex-col md:flex-row h-[780px] max-h-[85vh] transition-colors duration-300"
    >
      {/* Sidebar: Persisted Conversation Sessions */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
        }}
        className="w-full md:w-72 border-r flex flex-col justify-between p-4 flex-shrink-0 hidden sm:flex"
      >
        <div className="space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
              <span
                style={{ color: 'var(--text-primary)' }}
                className="text-xs uppercase font-semibold tracking-wider"
              >
                AI Conversations
              </span>
            </div>

            <button
              type="button"
              onClick={handleNewConversation}
              style={{
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent-hover)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-1.5 rounded-xl border hover:opacity-80 transition-all cursor-pointer"
              title="Start New Conversation"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleNewConversation}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="w-full py-2 px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Event Conversation</span>
          </button>

          {/* Persisted SQL Session History List */}
          <div className="space-y-1 pt-2">
            <span
              style={{ color: 'var(--text-muted)' }}
              className="text-[10px] uppercase font-semibold tracking-wider flex items-center justify-between px-2 mb-1"
            >
              <span>Saved Planning History</span>
              {isLoadingThreads && <Loader2 className="w-3 h-3 animate-spin" />}
            </span>

            {threads.length === 0 && !isLoadingThreads ? (
              <div style={{ color: 'var(--text-muted)' }} className="text-[11px] px-2 py-3">
                No saved conversations yet. Start chatting to persist your event plan.
              </div>
            ) : (
              threads.map((t) => (
                <div
                  key={t.id}
                  onClick={() => handleLoadThread(t.id)}
                  style={{
                    backgroundColor: t.id === threadId ? 'var(--accent-subtle)' : 'transparent',
                    color: t.id === threadId ? 'var(--accent-hover)' : 'var(--text-secondary)',
                  }}
                  className="p-2.5 rounded-xl flex items-center gap-2 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors group"
                >
                  <MessageSquare className="w-3.5 h-3.5 opacity-70 flex-shrink-0" />
                  <span className="truncate flex-1">{t.title}</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteThread(e, t.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-rose-500 transition-opacity cursor-pointer"
                    title="Delete thread"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar Footer Status */}
        <div
          className="pt-3 border-t text-[11px] space-y-2"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Gemini + LangGraph Connected</span>
          </div>
          <div className="truncate">
            Active Theme: <span className="font-semibold">{theme.name}</span>
          </div>
        </div>
      </div>

      {/* Main Chat Flow Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Chat Header */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="px-5 py-3.5 border-b flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3
                  style={{ color: 'var(--text-primary)' }}
                  className="text-sm font-bold leading-tight"
                >
                  Eventora Agentic AI Concierge
                </h3>
                <span
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase"
                >
                  Live Tool-Calling
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                Google Places discovery, INR budget optimization, real-world advice &amp; HITL approval
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewConversation}
            style={{ color: 'var(--text-muted)' }}
            className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            title="Start Fresh Conversation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Extracted Structured Event Requirements Context Strip */}
        {specChips.length > 0 && (
          <div
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="px-5 py-2 border-b flex flex-wrap items-center gap-1.5"
          >
            <span style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase font-semibold mr-1">
              Captured Specs:
            </span>
            {specChips.map((chip, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-secondary)',
                }}
                className="px-2 py-0.5 rounded-full border text-[11px] font-medium"
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        {/* Authentic Backend Reasoning & Tool Activity Strip */}
        {(reasoningStatus !== 'idle' || liveToolEvents.length > 0) && (
          <div
            className="px-5 py-2.5 border-b space-y-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {reasoningStatus !== 'idle' && (
              <ReasoningBadge status={reasoningStatus} label={reasoningLabel} />
            )}
            {liveToolEvents.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {liveToolEvents.map((te, idx) => (
                  <span
                    key={`${te.tool_name}-${idx}`}
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-secondary)',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium"
                  >
                    {te.status === 'started' ? (
                      <Loader2 className="w-3 h-3 animate-spin text-amber-500" />
                    ) : te.status === 'error' ? (
                      <AlertCircle className="w-3 h-3 text-rose-500" />
                    ) : (
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    )}
                    <span className="font-semibold">{te.tool_name}</span>
                    {te.duration_ms != null && (
                      <span className="opacity-65">({te.duration_ms}ms)</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Messages Stream Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                <div
                  style={
                    isUser
                      ? {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-primary)',
                        color: 'var(--text-primary)',
                      }
                      : {
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }
                  }
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 border shadow-sm text-xs mt-1"
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-white" />}
                </div>

                <div className="space-y-3 flex-1 min-w-0">
                  {/* Persisted Tool Trace Pills for this Message */}
                  {!isUser && msg.toolEvents && msg.toolEvents.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.toolEvents.map((te, i) => (
                        <span
                          key={i}
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-muted)',
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium"
                          title={te.summary || te.tool_name}
                        >
                          <Wrench className="w-2.5 h-2.5" />
                          <span>{te.tool_name}</span>
                          {te.duration_ms != null && <span>• {te.duration_ms}ms</span>}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    style={
                      isUser
                        ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: '#FFFFFF',
                        }
                        : {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-primary)',
                          color: 'var(--text-primary)',
                        }
                    }
                    className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-sm border ${isUser ? 'rounded-tr-none' : 'rounded-tl-none'
                      }`}
                  >
                    {msg.content || (msg.isStreaming ? 'Thinking...' : '')}
                  </div>

                  {/* Candidate Venue Cards */}
                  {msg.candidateVenues && msg.candidateVenues.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div
                        style={{ color: 'var(--text-muted)' }}
                        className="text-[11px] uppercase tracking-wider font-semibold"
                      >
                        Recommended Spaces ({msg.candidateVenues.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {msg.candidateVenues.map((cv: CandidateVenueSummary) => (
                          <ChatVenueCard
                            key={cv.venue_id}
                            venue={cv}
                            onSelectVenue={(vName) =>
                              handleSendMessage(
                                cv.source === 'google_places' || cv.source === 'openstreetmap'
                                  ? `Tell me full details for ${vName} (place ID ${cv.venue_id}) and compare its suitability for my event.`
                                  : `Tell me about ${vName} availability, rules, and pricing breakdown.`
                              )
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Budget Scenarios Card */}
                  {msg.budgetScenarios && msg.budgetScenarios.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div
                        style={{ color: 'var(--text-muted)' }}
                        className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Optimized Budget Scenarios ({msg.budgetScenarios.length})</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {msg.budgetScenarios.map((plan: any) => (
                          <div
                            key={plan.plan_id}
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-primary)',
                            }}
                            className="p-3.5 rounded-2xl border space-y-2 transition-all hover:border-[var(--accent-primary)] shadow-sm"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {plan.plan_name ? plan.plan_name.split(':')[0] : 'Scenario'}
                              </span>
                              {plan.budget_variance > 0 && (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                                  <TrendingDown className="w-2.5 h-2.5" />
                                  <span>-₹{Math.round(plan.budget_variance).toLocaleString('en-IN')}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>
                              ₹{Math.round(plan.total_estimated_cost).toLocaleString('en-IN')}
                            </div>
                            <p className="text-[11px] leading-tight font-light line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                              {plan.strategy_summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Vendor Recommendations Card */}
                  {msg.recommendedVendors && msg.recommendedVendors.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div
                        style={{ color: 'var(--text-muted)' }}
                        className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>Verified Event Partners ({msg.recommendedVendors.length})</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {msg.recommendedVendors.slice(0, 4).map((vendor: any) => (
                          <div
                            key={vendor.id}
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-primary)',
                            }}
                            className="p-3.5 rounded-2xl border space-y-1.5 transition-all hover:border-[var(--accent-primary)] shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <h5 className="text-xs font-semibold line-clamp-1" style={{ color: 'var(--text-primary)' }}>
                                {vendor.name}
                              </h5>
                              <span className="text-[10px] font-bold flex items-center gap-0.5 text-amber-500">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>{(vendor.rating || 4.8).toFixed(1)}</span>
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              <span>{vendor.category_name || 'Vendor Partner'}</span>
                              <span>•</span>
                              <span>{vendor.city}</span>
                            </div>
                            <div className="text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>
                              Base: ₹{vendor.base_price ? Math.round(vendor.base_price).toLocaleString('en-IN') : 'Quote'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interactive Clarification Questions */}
                  {!isUser && msg.clarificationQuestions && msg.clarificationQuestions.length > 0 && !msg.isStreaming && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.clarificationQuestions.map((q, qi) => (
                        <button
                          key={qi}
                          type="button"
                          onClick={() => setInputText(q)}
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-secondary)',
                          }}
                          className="px-2.5 py-1 rounded-full border text-[11px] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Human-in-the-Loop Approval Card */}
                  {msg.approvalRequired && msg.draftBooking && (
                    <HumanApprovalCard
                      draftBooking={msg.draftBooking}
                      quote={msg.activeQuote}
                      onApprove={(notes) => handleApprovalResume(true, notes)}
                      onReject={(reason) => handleApprovalResume(false, reason)}
                      isSubmitting={isProcessing}
                    />
                  )}

                  {/* Booking Receipt Card */}
                  {msg.draftBooking && msg.draftBooking.status === 'CONFIRMED' && (
                    <BookingReceiptCard booking={msg.draftBooking} />
                  )}

                  <div
                    style={{ color: 'var(--text-muted)' }}
                    className={`text-[10px] ${isUser ? 'text-right' : 'text-left'}`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Prompt Chips */}
        {messages.length <= 2 && (
          <div
            className="px-5 py-2.5 border-t overflow-x-auto scrollbar-none flex gap-2"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {INDIAN_QUICK_PROMPTS.map((qp, idx) => {
              const Icon = qp.icon;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(qp.prompt)}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-secondary)',
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap hover:border-current hover:opacity-90 transition-all cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-current" />
                  <span>{qp.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Input Bar Form */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-4 border-t"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask Eventora anything — venues, budgets, timelines, vendors, or real-world event advice..."
              disabled={isProcessing}
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="flex-1 px-4 py-3 rounded-2xl border text-xs sm:text-sm placeholder:opacity-50 focus:outline-none focus:border-current transition-all"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isProcessing}
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="p-3 rounded-2xl shadow-sm hover:opacity-90 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0"
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
