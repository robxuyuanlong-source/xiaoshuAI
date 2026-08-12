import assert from 'node:assert/strict';
import test from 'node:test';
import { toChatSessionListItem } from '../src/lib/chatSessions.ts';
import { resolveStoredChatState } from '../src/lib/usePersistentChatState.ts';

function createSession(id, updatedAt, content = `session-${id}`) {
  return {
    id,
    createdAt: updatedAt - 1,
    customTitle: null,
    isPinned: false,
    teachingMode: 'auto',
    updatedAt,
    selectedArtifactId: null,
    messages: [
      {
        id: `message-${id}`,
        role: 'assistant',
        content,
      },
    ],
  };
}

test('resolveStoredChatState keeps server sessions stable during hydration', () => {
  const serverSession = createSession('server-session', 50);
  const freshSession = createSession('fresh-session', 10);
  const serverSummary = toChatSessionListItem(serverSession);
  const initialState = {
    activeSessionId: serverSession.id,
    hydrationSource: 'server',
    initialServerSessionSummaries: [serverSummary],
    initialServerSessions: [serverSession],
    initialSession: freshSession,
    isTopAreaCollapsed: false,
    sessionSummaries: [serverSummary],
    sessions: [serverSession],
  };

  const result = resolveStoredChatState(initialState, {
    isTopAreaCollapsed: true,
    storedActiveSessionId: serverSession.id,
    storedSessions: [createSession('stored-session', 80)],
  });

  assert.equal(result.hydrationSource, 'server');
  assert.equal(result.activeSessionId, serverSession.id);
  assert.equal(result.isTopAreaCollapsed, true);
  assert.deepEqual(result.sessions, [serverSession]);
  assert.deepEqual(result.sessionSummaries, [serverSummary]);
});

test('resolveStoredChatState switches fresh sessions to storage after mount', () => {
  const freshSession = createSession('fresh-session', 10);
  const storedOlderSession = createSession('stored-older', 20);
  const storedLatestSession = createSession('stored-latest', 30);
  const initialState = {
    activeSessionId: freshSession.id,
    hydrationSource: 'fresh',
    initialServerSessionSummaries: [],
    initialServerSessions: [],
    initialSession: freshSession,
    isTopAreaCollapsed: false,
    sessionSummaries: [toChatSessionListItem(freshSession)],
    sessions: [freshSession],
  };

  const result = resolveStoredChatState(initialState, {
    isTopAreaCollapsed: true,
    storedActiveSessionId: storedOlderSession.id,
    storedSessions: [storedOlderSession, storedLatestSession],
  });

  assert.equal(result.hydrationSource, 'storage');
  assert.equal(result.activeSessionId, storedOlderSession.id);
  assert.equal(result.isTopAreaCollapsed, true);
  assert.deepEqual(result.sessions, [storedOlderSession, storedLatestSession]);
  assert.equal(result.sessionSummaries[0].id, storedLatestSession.id);
});

test('resolveStoredChatState only reapplies the collapse preference when storage is empty', () => {
  const freshSession = createSession('fresh-session', 10);
  const initialState = {
    activeSessionId: freshSession.id,
    hydrationSource: 'fresh',
    initialServerSessionSummaries: [],
    initialServerSessions: [],
    initialSession: freshSession,
    isTopAreaCollapsed: false,
    sessionSummaries: [toChatSessionListItem(freshSession)],
    sessions: [freshSession],
  };

  const result = resolveStoredChatState(initialState, {
    isTopAreaCollapsed: true,
    storedActiveSessionId: null,
    storedSessions: [],
  });

  assert.equal(result.hydrationSource, 'fresh');
  assert.equal(result.activeSessionId, freshSession.id);
  assert.equal(result.isTopAreaCollapsed, true);
  assert.deepEqual(result.sessions, [freshSession]);
});

test('resolveStoredChatState prefers an explicitly requested session over stored active state', () => {
  const requestedSession = createSession('requested-session', 40);
  const storedSession = createSession('stored-session', 60);
  const initialState = {
    activeSessionId: requestedSession.id,
    hydrationSource: 'server',
    initialServerSessionSummaries: [toChatSessionListItem(requestedSession)],
    initialServerSessions: [requestedSession],
    initialSession: createSession('fresh-session', 10),
    isTopAreaCollapsed: false,
    sessionSummaries: [toChatSessionListItem(requestedSession)],
    sessions: [requestedSession],
  };

  const result = resolveStoredChatState(initialState, {
    isTopAreaCollapsed: false,
    preferredActiveSessionId: requestedSession.id,
    storedActiveSessionId: storedSession.id,
    storedSessions: [storedSession],
  });

  assert.equal(result.activeSessionId, requestedSession.id);
  assert.equal(result.sessionSummaries[0].id, requestedSession.id);
  assert.deepEqual(result.sessions.map((session) => session.id), [requestedSession.id]);
});
