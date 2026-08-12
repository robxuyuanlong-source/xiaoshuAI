import { getDatabase } from './database';
import type { ChatMessage } from './chatArtifacts';
import {
  getSessionDisplayTitle,
  getSessionPreview,
  getSessionRoutingText,
  normalizeChatSession,
  sortSessions,
  type ChatSession,
  type ChatSessionListItem,
} from './chatSessions';
import { normalizeChatMessageStructuredData } from './chatMessageMetadata';
import { normalizeChatTeachingMode } from './chatTeachingMode';

type ChatSessionRow = {
  created_at: number;
  custom_title: string | null;
  id: string;
  is_pinned: number;
  selected_artifact_id: string | null;
  teaching_mode: string;
  updated_at: number;
  user_id: string;
};

type ChatMessageRow = {
  content: string;
  created_at: number;
  id: string;
  role: 'user' | 'assistant';
  session_id: string;
  structured_data_json: string | null;
  sort_index: number;
};

type ChatSessionSummaryMessageRow = Pick<
  ChatMessageRow,
  'content' | 'id' | 'role' | 'session_id' | 'sort_index' | 'structured_data_json'
>;

function parseJson<T>(value: string | null | undefined, fallback: T) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizeChatMessageInput(value: unknown): ChatMessage | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatMessage>;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.content !== 'string' ||
    (candidate.role !== 'user' && candidate.role !== 'assistant')
  ) {
    return null;
  }

  return {
    content: candidate.content,
    id: candidate.id,
    role: candidate.role,
    structuredData: normalizeChatMessageStructuredData(candidate.structuredData),
  };
}

type ChatSessionMetadataPatch = {
  customTitle?: unknown;
  isPinned?: unknown;
  selectedArtifactId?: unknown;
  teachingMode?: unknown;
  updatedAt?: unknown;
};

function normalizeSessionMetadataPatch(
  existingRow: ChatSessionRow,
  patchInput: ChatSessionMetadataPatch | null | undefined,
) {
  const patch = patchInput ?? {};

  return {
    customTitle:
      patch.customTitle === undefined
        ? existingRow.custom_title
        : typeof patch.customTitle === 'string' && patch.customTitle.trim()
          ? patch.customTitle.trim()
          : null,
    isPinned:
      patch.isPinned === undefined
        ? existingRow.is_pinned === 1
        : patch.isPinned === true,
    selectedArtifactId:
      patch.selectedArtifactId === undefined
        ? existingRow.selected_artifact_id
        : typeof patch.selectedArtifactId === 'string' && patch.selectedArtifactId.trim()
          ? patch.selectedArtifactId
          : null,
    teachingMode:
      patch.teachingMode === undefined
        ? existingRow.teaching_mode
        : normalizeChatTeachingMode(patch.teachingMode),
    updatedAt:
      typeof patch.updatedAt === 'number' && Number.isFinite(patch.updatedAt)
        ? patch.updatedAt
        : Date.now(),
  };
}

function mapChatSession(
  row: ChatSessionRow,
  messageRows: ChatMessageRow[],
): ChatSession | null {
  return normalizeChatSession({
    createdAt: row.created_at,
    customTitle: row.custom_title,
    id: row.id,
    isPinned: row.is_pinned === 1,
    messages: messageRows
      .sort((left, right) => left.sort_index - right.sort_index)
      .map((message) => ({
        content: message.content,
        id: message.id,
        role: message.role,
        structuredData: normalizeChatMessageStructuredData(
          parseJson(message.structured_data_json, null),
        ),
      })),
    selectedArtifactId: row.selected_artifact_id,
    teachingMode: row.teaching_mode,
    updatedAt: row.updated_at,
  });
}

function listMessageRowsForSession(sessionId: string) {
  return getDatabase().prepare(`
    SELECT *
    FROM chat_messages
    WHERE session_id = :sessionId
    ORDER BY sort_index ASC
  `).all<ChatMessageRow>({ sessionId });
}

function listMessageRowsForSessions(sessionIds: string[]) {
  if (sessionIds.length === 0) {
    return new Map<string, ChatMessageRow[]>();
  }

  const placeholders = sessionIds.map((_, index) => `:sessionId${index}`).join(', ');
  const params = Object.fromEntries(
    sessionIds.map((sessionId, index) => [`sessionId${index}`, sessionId]),
  );
  const rows = getDatabase().prepare(`
    SELECT *
    FROM chat_messages
    WHERE session_id IN (${placeholders})
    ORDER BY session_id ASC, sort_index ASC
  `).all<ChatMessageRow>(params);

  const groupedRows = new Map<string, ChatMessageRow[]>();

  for (const row of rows) {
    const currentRows = groupedRows.get(row.session_id) ?? [];
    currentRows.push(row);
    groupedRows.set(row.session_id, currentRows);
  }

  return groupedRows;
}

function createSessionIdParams(sessionIds: string[]) {
  return {
    params: Object.fromEntries(
      sessionIds.map((sessionId, index) => [`sessionId${index}`, sessionId]),
    ),
    placeholders: sessionIds.map((_, index) => `:sessionId${index}`).join(', '),
  };
}

function listSummaryMessageRowsForSessions(sessionIds: string[]) {
  if (sessionIds.length === 0) {
    return new Map<string, ChatSessionSummaryMessageRow[]>();
  }

  const { params, placeholders } = createSessionIdParams(sessionIds);
  const db = getDatabase();
  const firstUserRows = db.prepare(`
    SELECT id, session_id, role, content, structured_data_json, sort_index
    FROM (
      SELECT
        id,
        session_id,
        role,
        content,
        structured_data_json,
        sort_index,
        ROW_NUMBER() OVER (
          PARTITION BY session_id
          ORDER BY sort_index ASC
        ) AS row_number
      FROM chat_messages
      WHERE session_id IN (${placeholders}) AND role = 'user'
    )
    WHERE row_number <= 4
    ORDER BY session_id ASC, sort_index ASC
  `).all<ChatSessionSummaryMessageRow>(params);
  const latestRows = db.prepare(`
    SELECT id, session_id, role, content, structured_data_json, sort_index
    FROM (
      SELECT
        id,
        session_id,
        role,
        content,
        structured_data_json,
        sort_index,
        ROW_NUMBER() OVER (
          PARTITION BY session_id
          ORDER BY sort_index DESC
        ) AS row_number
      FROM chat_messages
      WHERE session_id IN (${placeholders})
    )
    WHERE row_number <= 6
    ORDER BY session_id ASC, sort_index DESC
  `).all<ChatSessionSummaryMessageRow>(params);

  const groupedRows = new Map<string, Map<string, ChatSessionSummaryMessageRow>>();

  for (const row of firstUserRows.concat(latestRows)) {
    const sessionRows = groupedRows.get(row.session_id) ?? new Map();
    sessionRows.set(row.id, row);
    groupedRows.set(row.session_id, sessionRows);
  }

  return new Map(
    [...groupedRows.entries()].map(([sessionId, rows]) => [
      sessionId,
      [...rows.values()].sort((left, right) => left.sort_index - right.sort_index),
    ]),
  );
}

function readOwnedSession(userId: string, sessionId: string) {
  const row = getOwnedSessionRow(userId, sessionId);
  if (!row) {
    return null;
  }

  return mapChatSession(row, listMessageRowsForSession(sessionId));
}

function getOwnedSessionRow(userId: string, sessionId: string) {
  return getDatabase()
    .prepare(`
      SELECT *
      FROM chat_sessions
      WHERE id = :sessionId AND user_id = :userId
    `)
    .get<ChatSessionRow>({ sessionId, userId });
}

export async function listUserChatSessions(userId: string) {
  const db = getDatabase();
  const sessionRows = db.prepare(`
    SELECT *
    FROM chat_sessions
    WHERE user_id = :userId
  `).all<ChatSessionRow>({ userId });
  const groupedMessageRows = listMessageRowsForSessions(sessionRows.map((row) => row.id));

  const sessions = sessionRows
    .map((row) =>
      mapChatSession(
        row,
        groupedMessageRows.get(row.id) ?? [],
      ),
    )
    .filter((session): session is ChatSession => session !== null);

  return sortSessions(sessions);
}

export async function listUserChatSessionListItems(userId: string): Promise<ChatSessionListItem[]> {
  const sessionRows = getDatabase().prepare(`
    SELECT *
    FROM chat_sessions
    WHERE user_id = :userId
  `).all<ChatSessionRow>({ userId });
  const groupedMessageRows = listSummaryMessageRowsForSessions(
    sessionRows.map((row) => row.id),
  );

  return sessionRows.map((row) => {
    const messages = (groupedMessageRows.get(row.id) ?? []).map((message) => ({
      content: message.content,
      id: message.id,
      role: message.role,
      structuredData: normalizeChatMessageStructuredData(
        parseJson(message.structured_data_json, null),
      ),
    }));

    return {
      id: row.id,
      isPinned: row.is_pinned === 1,
      preview: getSessionPreview(messages),
      routingText: getSessionRoutingText(messages),
      title: getSessionDisplayTitle({
        customTitle: row.custom_title,
        messages,
      }),
      updatedAt: row.updated_at,
    };
  }).sort((left, right) => {
    if (left.isPinned !== right.isPinned) {
      return left.isPinned ? -1 : 1;
    }

    return right.updatedAt - left.updatedAt;
  });
}

export async function readUserChatSession(userId: string, sessionId: string) {
  return readOwnedSession(userId, sessionId);
}

export async function upsertUserChatSession(userId: string, sessionInput: unknown) {
  const session = normalizeChatSession(sessionInput);
  if (!session) {
    throw new Error('聊天会话格式不合法。');
  }

  const db = getDatabase();
  const existing = getOwnedSessionRow(userId, session.id);
  const conflict = existing
    ? null
    : db.prepare('SELECT user_id FROM chat_sessions WHERE id = :sessionId').get<{ user_id: string }>({
        sessionId: session.id,
      });

  if (conflict?.user_id && conflict.user_id !== userId) {
    throw new Error('聊天会话不存在或无权访问。');
  }

  db.exec('BEGIN');

  try {
    db.prepare(`
      INSERT INTO chat_sessions (
        id, user_id, custom_title, is_pinned, teaching_mode,
        selected_artifact_id, created_at, updated_at
      ) VALUES (
        :id, :userId, :customTitle, :isPinned, :teachingMode,
        :selectedArtifactId, :createdAt, :updatedAt
      )
      ON CONFLICT(id) DO UPDATE SET
        custom_title = excluded.custom_title,
        is_pinned = excluded.is_pinned,
        teaching_mode = excluded.teaching_mode,
        selected_artifact_id = excluded.selected_artifact_id,
        updated_at = excluded.updated_at
    `).run({
      createdAt: session.createdAt,
      customTitle: session.customTitle,
      id: session.id,
      isPinned: session.isPinned ? 1 : 0,
      selectedArtifactId: session.selectedArtifactId,
      teachingMode: session.teachingMode,
      updatedAt: session.updatedAt,
      userId,
    });

    db.prepare('DELETE FROM chat_messages WHERE session_id = :sessionId').run({
      sessionId: session.id,
    });

    const insertMessage = db.prepare(`
      INSERT INTO chat_messages (
        id, session_id, role, content, structured_data_json, sort_index, created_at
      ) VALUES (
        :id, :sessionId, :role, :content, :structuredDataJson, :sortIndex, :createdAt
      )
    `);

    session.messages.forEach((message, index) => {
      insertMessage.run({
        content: message.content,
        createdAt: session.createdAt + index,
        id: message.id,
        role: message.role,
        sessionId: session.id,
        structuredDataJson: message.structuredData
          ? JSON.stringify(message.structuredData)
          : null,
        sortIndex: index,
      });
    });

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return session;
}

export async function patchUserChatSessionMetadata(
  userId: string,
  sessionId: string,
  patchInput: ChatSessionMetadataPatch | null | undefined,
) {
  const existingRow = getOwnedSessionRow(userId, sessionId);
  if (!existingRow) {
    throw new Error('聊天会话不存在或无权访问。');
  }

  const patch = normalizeSessionMetadataPatch(existingRow, patchInput);
  getDatabase().prepare(`
    UPDATE chat_sessions
    SET custom_title = :customTitle,
        is_pinned = :isPinned,
        teaching_mode = :teachingMode,
        selected_artifact_id = :selectedArtifactId,
        updated_at = :updatedAt
    WHERE id = :sessionId AND user_id = :userId
  `).run({
    customTitle: patch.customTitle,
    isPinned: patch.isPinned ? 1 : 0,
    selectedArtifactId: patch.selectedArtifactId,
    sessionId,
    teachingMode: patch.teachingMode,
    updatedAt: patch.updatedAt,
    userId,
  });

  const session = await readOwnedSession(userId, sessionId);
  if (!session) {
    throw new Error('聊天会话更新后读取失败。');
  }

  return session;
}

export async function appendUserChatSessionMessage(
  userId: string,
  sessionId: string,
  messageInput: unknown,
  options?: { sessionPatch?: ChatSessionMetadataPatch | null | undefined },
) {
  const message = normalizeChatMessageInput(messageInput);
  if (!message) {
    throw new Error('聊天消息格式不合法。');
  }

  const db = getDatabase();
  const existingSessionRow = getOwnedSessionRow(userId, sessionId);
  if (!existingSessionRow) {
    throw new Error('聊天会话不存在或无权访问。');
  }

  const patch = normalizeSessionMetadataPatch(existingSessionRow, options?.sessionPatch);
  const conflictingMessage = db.prepare(`
    SELECT id, session_id
    FROM chat_messages
    WHERE id = :messageId
  `).get<{ id: string; session_id: string }>({ messageId: message.id });

  if (conflictingMessage?.session_id && conflictingMessage.session_id !== sessionId) {
    throw new Error('聊天消息不存在或无权访问。');
  }

  db.exec('BEGIN');

  try {
    if (conflictingMessage?.session_id === sessionId) {
      db.prepare(`
        UPDATE chat_messages
        SET role = :role,
            content = :content,
            structured_data_json = :structuredDataJson
        WHERE id = :messageId AND session_id = :sessionId
      `).run({
        content: message.content,
        messageId: message.id,
        role: message.role,
        sessionId,
        structuredDataJson: message.structuredData
          ? JSON.stringify(message.structuredData)
          : null,
      });
    } else {
      const nextSortIndex = db.prepare(`
        SELECT COALESCE(MAX(sort_index), -1) + 1 AS next_sort_index
        FROM chat_messages
        WHERE session_id = :sessionId
      `).get<{ next_sort_index: number }>({ sessionId })?.next_sort_index ?? 0;

      db.prepare(`
        INSERT INTO chat_messages (
          id, session_id, role, content, structured_data_json, sort_index, created_at
        ) VALUES (
          :id, :sessionId, :role, :content, :structuredDataJson, :sortIndex, :createdAt
        )
      `).run({
        content: message.content,
        createdAt: Date.now(),
        id: message.id,
        role: message.role,
        sessionId,
        sortIndex: nextSortIndex,
        structuredDataJson: message.structuredData
          ? JSON.stringify(message.structuredData)
          : null,
      });
    }

    db.prepare(`
      UPDATE chat_sessions
      SET custom_title = :customTitle,
          is_pinned = :isPinned,
          teaching_mode = :teachingMode,
          selected_artifact_id = :selectedArtifactId,
          updated_at = :updatedAt
      WHERE id = :sessionId AND user_id = :userId
    `).run({
      customTitle: patch.customTitle,
      isPinned: patch.isPinned ? 1 : 0,
      selectedArtifactId: patch.selectedArtifactId,
      sessionId,
      teachingMode: patch.teachingMode,
      updatedAt: patch.updatedAt,
      userId,
    });

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  const session = await readOwnedSession(userId, sessionId);
  if (!session) {
    throw new Error('聊天消息保存后读取失败。');
  }

  return session;
}

export async function updateUserChatSessionMessage(
  userId: string,
  sessionId: string,
  messageId: string,
  messagePatchInput: {
    content?: unknown;
    structuredData?: unknown;
    updatedAt?: unknown;
  },
) {
  const existingSessionRow = getOwnedSessionRow(userId, sessionId);
  if (!existingSessionRow) {
    throw new Error('聊天会话不存在或无权访问。');
  }

  const existingMessage = getDatabase().prepare(`
    SELECT id, role, content, session_id, structured_data_json
    FROM chat_messages
    WHERE id = :messageId
  `).get<{
    content: string;
    id: string;
    role: 'user' | 'assistant';
    session_id: string;
    structured_data_json: string | null;
  }>({ messageId });

  if (!existingMessage || existingMessage.session_id !== sessionId) {
    throw new Error('聊天消息不存在或无权访问。');
  }

  const nextContent =
    typeof messagePatchInput.content === 'string'
      ? messagePatchInput.content
      : existingMessage.content;
  const nextStructuredData =
    messagePatchInput.structuredData === undefined
      ? parseJson(existingMessage.structured_data_json, null)
      : normalizeChatMessageStructuredData(messagePatchInput.structuredData);
  const updatedAt =
    typeof messagePatchInput.updatedAt === 'number' &&
    Number.isFinite(messagePatchInput.updatedAt)
      ? messagePatchInput.updatedAt
      : Date.now();

  getDatabase().prepare(`
    UPDATE chat_messages
    SET content = :content,
        structured_data_json = :structuredDataJson
    WHERE id = :messageId AND session_id = :sessionId
  `).run({
    content: nextContent,
    messageId,
    sessionId,
    structuredDataJson: nextStructuredData
      ? JSON.stringify(nextStructuredData)
      : null,
  });
  getDatabase().prepare(`
    UPDATE chat_sessions
    SET updated_at = :updatedAt
    WHERE id = :sessionId AND user_id = :userId
  `).run({
    sessionId,
    updatedAt,
    userId,
  });

  const session = await readOwnedSession(userId, sessionId);
  if (!session) {
    throw new Error('聊天消息更新后读取失败。');
  }

  return session;
}

export async function deleteUserChatSession(userId: string, sessionId: string) {
  const ownedSession = getOwnedSessionRow(userId, sessionId);
  if (!ownedSession) {
    return false;
  }

  getDatabase().prepare(`
    DELETE FROM chat_sessions
    WHERE id = :sessionId AND user_id = :userId
  `).run({
    sessionId,
    userId,
  });

  return true;
}
