'use client';

import { useEffect, useState } from 'react';
import type { ChatMessage } from './chatArtifacts';
import {
  createChatSession,
  mergeChatSessionListItems,
  normalizeChatSessionListItems,
  normalizeStoredSessions,
  toChatSessionListItem,
  type ChatSession,
  type ChatSessionListItem,
} from './chatSessions';

const SESSION_STORAGE_WRITE_DELAY_MS = 400;

function getStorageKey(userId: string) {
  return `ai-learning-studio.sessions.${userId}`;
}

function getActiveSessionStorageKey(userId: string) {
  return `ai-learning-studio.active-session-id.${userId}`;
}

function getTopAreaStorageKey(userId: string) {
  return `ai-learning-studio.top-area-collapsed.${userId}`;
}

function readStoredSessions(storageKey: string) {
  try {
    const rawValue = window.localStorage.getItem(storageKey);
    if (!rawValue) {
      return [];
    }

    return normalizeStoredSessions(JSON.parse(rawValue));
  } catch {
    return [];
  }
}

function readStoredActiveSessionId(storageKey: string) {
  try {
    const value = window.localStorage.getItem(storageKey);
    return value && value.trim() ? value : null;
  } catch {
    return null;
  }
}

function readStoredBoolean(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

interface UsePersistentChatStateOptions {
  createInitialMessages: () => ChatMessage[];
  initialSession: ChatSession | null;
  initialSessionSummaries: ChatSessionListItem[];
  preferredActiveSessionId?: string | null;
  userId: string;
}

type ChatStateHydrationSource = 'fresh' | 'server' | 'storage';

interface InitialChatState {
  activeSessionId: string;
  hydrationSource: ChatStateHydrationSource;
  initialServerSessionSummaries: ChatSessionListItem[];
  initialServerSessions: ChatSession[];
  sessionSummaries: ChatSessionListItem[];
  initialSession: ChatSession;
  isTopAreaCollapsed: boolean;
  sessions: ChatSession[];
}

function createInitialChatState({
  createInitialMessages,
  initialSession,
  initialSessionSummaries,
}: {
  createInitialMessages: () => ChatMessage[];
  initialSession: ChatSession | null;
  initialSessionSummaries: ChatSessionListItem[];
}): InitialChatState {
  const initialServerSessions = initialSession ? [initialSession] : [];
  const freshSession = createChatSession(createInitialMessages());
  const initialServerSessionSummaries = normalizeChatSessionListItems(initialSessionSummaries);
  const defaultFreshSummary = toChatSessionListItem(freshSession);
  const serverSessionSummaries =
    initialServerSessionSummaries.length > 0
      ? initialServerSessionSummaries
      : initialServerSessions.map((session) => toChatSessionListItem(session));
  const hasServerState =
    serverSessionSummaries.length > 0 || initialServerSessions.length > 0;

  return {
    activeSessionId:
      serverSessionSummaries[0]?.id ??
      initialServerSessions[0]?.id ??
      freshSession.id,
    hydrationSource: hasServerState ? 'server' : 'fresh',
    initialServerSessionSummaries: serverSessionSummaries,
    initialServerSessions,
    initialSession: freshSession,
    sessionSummaries:
      serverSessionSummaries.length > 0
        ? serverSessionSummaries
        : [defaultFreshSummary],
    isTopAreaCollapsed: false,
    sessions: initialServerSessions.length > 0 ? initialServerSessions : [freshSession],
  };
}

export function resolveStoredChatState(
  initialState: InitialChatState,
  {
    isTopAreaCollapsed,
    preferredActiveSessionId,
    storedActiveSessionId,
    storedSessions,
  }: {
    isTopAreaCollapsed: boolean;
    preferredActiveSessionId?: string | null;
    storedActiveSessionId: string | null;
    storedSessions: ChatSession[];
  },
): InitialChatState {
  const hasPreferredServerSession =
    !!preferredActiveSessionId &&
    initialState.initialServerSessionSummaries.some(
      (session) => session.id === preferredActiveSessionId,
    );

  if (initialState.hydrationSource === 'server') {
    if (hasPreferredServerSession) {
      return {
        ...initialState,
        activeSessionId: preferredActiveSessionId,
        isTopAreaCollapsed,
      };
    }

    const hasStoredActiveSession =
      !!storedActiveSessionId &&
      initialState.initialServerSessionSummaries.some(
        (session) => session.id === storedActiveSessionId,
      );

    return {
      ...initialState,
      activeSessionId:
        hasStoredActiveSession
          ? storedActiveSessionId
          : initialState.initialServerSessionSummaries[0]?.id ??
            initialState.activeSessionId,
      isTopAreaCollapsed,
    };
  }

  if (storedSessions.length > 0) {
    const hasPreferredStoredSession =
      !!preferredActiveSessionId &&
      storedSessions.some((session) => session.id === preferredActiveSessionId);
    const storedSummaries = storedSessions.map((session) => toChatSessionListItem(session));
    const hasStoredActiveSession =
      !!storedActiveSessionId &&
      storedSessions.some((session) => session.id === storedActiveSessionId);
    const mergedSummaries = mergeChatSessionListItems(
      initialState.initialServerSessionSummaries,
      storedSummaries,
    );
    const latestSessionSummary = mergedSummaries[0];
    const mergedSessions =
      hasPreferredServerSession && !hasPreferredStoredSession
        ? [
            ...initialState.initialServerSessions,
            ...storedSessions.filter(
              (session) => session.id !== preferredActiveSessionId,
            ),
          ]
        : storedSessions;

    return {
      ...initialState,
      activeSessionId:
        hasPreferredStoredSession || (hasPreferredServerSession && !hasPreferredStoredSession)
          ? preferredActiveSessionId
          : hasStoredActiveSession
          ? storedActiveSessionId
          : latestSessionSummary?.id ?? storedSessions[0].id,
      hydrationSource: 'storage',
      isTopAreaCollapsed,
      sessionSummaries: mergedSummaries,
      sessions: mergedSessions,
    };
  }

  if (hasPreferredServerSession) {
    return {
      ...initialState,
      activeSessionId: preferredActiveSessionId,
      isTopAreaCollapsed,
    };
  }

  return {
    ...initialState,
    isTopAreaCollapsed,
  };
}

export function usePersistentChatState({
  createInitialMessages,
  initialSession,
  initialSessionSummaries,
  preferredActiveSessionId,
  userId,
}: UsePersistentChatStateOptions) {
  const storageKey = getStorageKey(userId);
  const activeSessionStorageKey = getActiveSessionStorageKey(userId);
  const topAreaStorageKey = getTopAreaStorageKey(userId);
  const [initialState] = useState(() =>
    createInitialChatState({
      createInitialMessages,
      initialSession,
      initialSessionSummaries,
    }),
  );
  const [hydrationSource, setHydrationSource] = useState(initialState.hydrationSource);
  const [sessions, setSessions] = useState<ChatSession[]>(initialState.sessions);
  const [activeSessionId, setActiveSessionId] = useState(initialState.activeSessionId);
  const [isTopAreaCollapsed, setIsTopAreaCollapsed] = useState(initialState.isTopAreaCollapsed);
  const [sessionSummaries, setSessionSummaries] = useState<ChatSessionListItem[]>(
    initialState.sessionSummaries,
  );
  const [isStorageReady, setIsStorageReady] = useState(false);

  useEffect(() => {
    // Defer storage hydration so the first client render matches the server HTML.
    const timeoutId = window.setTimeout(() => {
      const storedState = resolveStoredChatState(initialState, {
        isTopAreaCollapsed: readStoredBoolean(topAreaStorageKey),
        preferredActiveSessionId,
        storedActiveSessionId: readStoredActiveSessionId(activeSessionStorageKey),
        storedSessions: readStoredSessions(storageKey),
      });

      setActiveSessionId(storedState.activeSessionId);
      setHydrationSource(storedState.hydrationSource);
      setIsTopAreaCollapsed(storedState.isTopAreaCollapsed);
      setSessionSummaries(storedState.sessionSummaries);
      setSessions(storedState.sessions);
      setIsStorageReady(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [
    activeSessionStorageKey,
    initialState,
    preferredActiveSessionId,
    storageKey,
    topAreaStorageKey,
  ]);

  useEffect(() => {
    if (!isStorageReady) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      window.localStorage.setItem(storageKey, JSON.stringify(sessions));
    }, SESSION_STORAGE_WRITE_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [isStorageReady, sessions, storageKey]);

  useEffect(() => {
    if (!isStorageReady || !activeSessionId) {
      return;
    }

    window.localStorage.setItem(activeSessionStorageKey, activeSessionId);
  }, [activeSessionId, activeSessionStorageKey, isStorageReady]);

  useEffect(() => {
    if (!isStorageReady) {
      return;
    }

    window.localStorage.setItem(topAreaStorageKey, isTopAreaCollapsed ? '1' : '0');
  }, [isStorageReady, isTopAreaCollapsed, topAreaStorageKey]);

  return {
    activeSessionId,
    hydrationSource,
    initialServerSessions: initialState.initialServerSessions,
    initialSession: initialState.initialSession,
    isStorageReady,
    isTopAreaCollapsed,
    sessionSummaries,
    sessions,
    setActiveSessionId,
    setIsTopAreaCollapsed,
    setSessionSummaries,
    setSessions,
  };
}
