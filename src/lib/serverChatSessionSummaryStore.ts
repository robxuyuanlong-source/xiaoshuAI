import { getDatabase } from './database';
import {
  normalizeChatSessionSummary,
  type ChatSessionSummary,
} from './chatSessionSummary';

function getOwnedSessionRow(userId: string, sessionId: string) {
  return getDatabase()
    .prepare(`
      SELECT id
      FROM chat_sessions
      WHERE id = :sessionId AND user_id = :userId
    `)
    .get<{ id: string }>({ sessionId, userId });
}

export async function readUserChatSessionSummary(userId: string, sessionId: string) {
  const ownedSession = getOwnedSessionRow(userId, sessionId);
  if (!ownedSession) {
    return null;
  }

  const row = getDatabase()
    .prepare(`
      SELECT summary_json
      FROM chat_session_summaries
      WHERE session_id = :sessionId
    `)
    .get<{ summary_json: string }>({ sessionId });

  if (!row?.summary_json) {
    return null;
  }

  try {
    return normalizeChatSessionSummary(JSON.parse(row.summary_json));
  } catch {
    return null;
  }
}

export async function writeUserChatSessionSummary(
  userId: string,
  sessionId: string,
  summaryInput: unknown,
) {
  const ownedSession = getOwnedSessionRow(userId, sessionId);
  if (!ownedSession) {
    throw new Error('聊天会话不存在或无权访问。');
  }

  const summary: ChatSessionSummary = normalizeChatSessionSummary({
    ...normalizeChatSessionSummary(summaryInput),
    updatedAt: Date.now(),
  });

  getDatabase()
    .prepare(`
      INSERT INTO chat_session_summaries (session_id, summary_json, updated_at)
      VALUES (:sessionId, :summaryJson, :updatedAt)
      ON CONFLICT(session_id) DO UPDATE SET
        summary_json = excluded.summary_json,
        updated_at = excluded.updated_at
    `)
    .run({
      sessionId,
      summaryJson: JSON.stringify(summary),
      updatedAt: summary.updatedAt,
    });

  return summary;
}
