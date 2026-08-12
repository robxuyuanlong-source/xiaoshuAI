import {
  normalizeChatSessionListItems,
  normalizeStoredSessions,
  type ChatSession,
  type ChatSessionListItem,
} from './chatSessions';
import type { ChatMessage, ChatRole } from './chatArtifacts';
import type { ChatMessageStructuredData } from './chatMessageMetadata';
import type { ChatTeachingMode } from './chatTeachingMode';

interface ChatSessionsResponse {
  error?: string;
  session?: ChatSession;
  sessionSummaries?: ChatSessionListItem[];
  sessions?: ChatSession[];
}

export interface ChatSessionMetadataPatch {
  customTitle?: string | null;
  isPinned?: boolean;
  selectedArtifactId?: string | null;
  teachingMode?: ChatTeachingMode;
  updatedAt?: number;
}

async function parseChatSessionsResponse(response: Response) {
  const payload = (await response.json()) as ChatSessionsResponse;
  if (!response.ok) {
    throw new Error(payload.error || '聊天会话请求失败。');
  }

  return payload;
}

export async function fetchChatSessions() {
  const response = await fetch('/api/chat-sessions', { method: 'GET' });
  const payload = await parseChatSessionsResponse(response);
  return normalizeStoredSessions(payload.sessions ?? []);
}

export async function fetchChatSessionSummaries() {
  const response = await fetch('/api/chat-sessions', { method: 'GET' });
  const payload = await parseChatSessionsResponse(response);
  return normalizeChatSessionListItems(payload.sessionSummaries ?? []);
}

export async function fetchChatSession(sessionId: string) {
  const response = await fetch(`/api/chat-sessions/${sessionId}`, {
    method: 'GET',
  });
  const payload = await parseChatSessionsResponse(response);
  return payload.session ?? null;
}

export async function saveChatSession(session: ChatSession) {
  const response = await fetch(`/api/chat-sessions/${session.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ session }),
  });
  const payload = await parseChatSessionsResponse(response);
  return payload.session ?? session;
}

export async function patchChatSessionMetadata(
  sessionId: string,
  patch: ChatSessionMetadataPatch,
) {
  const response = await fetch(`/api/chat-sessions/${sessionId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ patch }),
  });
  const payload = await parseChatSessionsResponse(response);
  return payload.session ?? null;
}

export async function appendChatSessionMessage(
  sessionId: string,
  message: ChatMessage,
  sessionPatch?: ChatSessionMetadataPatch,
) {
  const response = await fetch(`/api/chat-sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      sessionPatch,
    }),
  });
  const payload = await parseChatSessionsResponse(response);
  return payload.session ?? null;
}

export async function updateChatSessionMessage(
  sessionId: string,
  messageId: string,
  patch: {
    content?: string;
    structuredData?: ChatMessageStructuredData | null;
    updatedAt?: number;
  },
) {
  const response = await fetch(`/api/chat-sessions/${sessionId}/messages/${messageId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ patch }),
  });
  const payload = await parseChatSessionsResponse(response);
  return payload.session ?? null;
}

export async function removeChatSession(sessionId: string) {
  const response = await fetch(`/api/chat-sessions/${sessionId}`, {
    method: 'DELETE',
  });
  await parseChatSessionsResponse(response);
}

export async function refreshChatSessionSummary(
  sessionId: string,
  messages: Array<{ content: string; role: ChatRole }>,
) {
  const response = await fetch(`/api/chat-sessions/${sessionId}/summary`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messages }),
  });
  await parseChatSessionsResponse(response);
}
