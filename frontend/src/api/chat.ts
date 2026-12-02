import type {
  AIChatRequest,
  AIChatResponse,
  ChatRequest,
  ChatResumeRequest,
  ChatResponse,
  ChatThreadState,
  ConversationDetail,
  ConversationThreadSummary,
  ToolEventSummary,
} from '../types/agent';

const API_BASE = '/api/v1/chat';
const AI_API_BASE = '/api/ai';

export async function sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Agent message failed: ${res.statusText}`);
  }
  return res.json();
}

export async function resumeChatWithApproval(
  threadId: string,
  request: ChatResumeRequest
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/${threadId}/resume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Agent resume failed: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchChatThreadState(threadId: string): Promise<ChatThreadState> {
  const res = await fetch(`${API_BASE}/${threadId}/state`);
  if (!res.ok) {
    throw new Error(`Failed to fetch thread state for ${threadId}: ${res.statusText}`);
  }
  return res.json();
}

export async function sendAIChatStream(
  request: AIChatRequest,
  callbacks: {
    onStatus?: (data: { step: string; thread_id: string; provider?: string }) => void;
    onToolEvent?: (event: ToolEventSummary) => void;
    onDelta?: (text: string) => void;
    onDone?: (payload: AIChatResponse) => void;
    onError?: (message: string) => void;
    signal?: AbortSignal;
  }
): Promise<void> {
  const res = await fetch(`${AI_API_BASE}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal: callbacks.signal,
  });

  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `AI Concierge request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatchEventBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;

    const rawData = dataLines.join('\n');
    try {
      const parsed = JSON.parse(rawData);
      if (eventName === 'status') {
        callbacks.onStatus?.(parsed);
      } else if (eventName === 'tool_event') {
        callbacks.onToolEvent?.(parsed);
      } else if (eventName === 'delta') {
        callbacks.onDelta?.(parsed.text || '');
      } else if (eventName === 'done') {
        callbacks.onDone?.(parsed);
      } else if (eventName === 'error') {
        callbacks.onError?.(parsed.detail || 'AI stream error');
      }
    } catch {
      // Ignore malformed SSE chunk
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() || '';
    for (const block of parts) {
      if (block.trim()) {
        dispatchEventBlock(block);
      }
    }
  }
  if (buffer.trim()) {
    dispatchEventBlock(buffer);
  }
}

export async function fetchConversations(): Promise<ConversationThreadSummary[]> {
  const res = await fetch(`${AI_API_BASE}/conversations`);
  if (!res.ok) {
    throw new Error(`Failed to fetch conversations (${res.status})`);
  }
  return res.json();
}

export async function fetchConversationDetail(threadId: string): Promise<ConversationDetail> {
  const res = await fetch(`${AI_API_BASE}/conversations/${encodeURIComponent(threadId)}`);
  if (!res.ok) {
    throw new Error(`Failed to load conversation history (${res.status})`);
  }
  return res.json();
}

export async function deleteConversation(threadId: string): Promise<void> {
  const res = await fetch(`${AI_API_BASE}/conversations/${encodeURIComponent(threadId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error(`Failed to delete conversation (${res.status})`);
  }
}
