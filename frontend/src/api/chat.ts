import type { ChatRequest, ChatResumeRequest, ChatResponse, ChatThreadState } from '../types/agent';

const API_BASE = '/api/v1/chat';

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
