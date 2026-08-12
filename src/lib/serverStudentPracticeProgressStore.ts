import { getDatabase } from './database';

export interface StudentPracticeProgressRecord {
  state: unknown;
  storageKeySuffix: string;
  updatedAt: number;
  userId: string;
}

function normalizeStorageKeySuffix(value: string | null | undefined) {
  if (!value || !/^[a-z0-9_-]{3,32}$/i.test(value)) {
    return null;
  }

  return value.toLowerCase();
}

function parseStoredState(contentJson: string) {
  try {
    return JSON.parse(contentJson);
  } catch {
    return null;
  }
}

export async function readStudentPracticeProgress(
  userId: string,
  storageKeySuffix: string | null | undefined,
) {
  const normalizedSuffix = normalizeStorageKeySuffix(storageKeySuffix);
  if (!normalizedSuffix) {
    return null;
  }

  const row = getDatabase()
    .prepare(`
      SELECT content_json, updated_at
      FROM student_practice_progress
      WHERE user_id = :userId AND storage_key_suffix = :storageKeySuffix
    `)
    .get<{ content_json: string; updated_at: number }>({
      storageKeySuffix: normalizedSuffix,
      userId,
    });

  if (!row) {
    return null;
  }

  return {
    state: parseStoredState(row.content_json),
    storageKeySuffix: normalizedSuffix,
    updatedAt: row.updated_at,
    userId,
  } satisfies StudentPracticeProgressRecord;
}

export async function writeStudentPracticeProgress(
  userId: string,
  storageKeySuffix: string,
  state: unknown,
) {
  const normalizedSuffix = normalizeStorageKeySuffix(storageKeySuffix);
  if (!normalizedSuffix) {
    throw new Error('Invalid student practice storage suffix.');
  }

  if (!state || typeof state !== 'object') {
    throw new Error('Invalid student practice state.');
  }

  const updatedAt = Date.now();
  const contentJson = JSON.stringify(state);

  getDatabase()
    .prepare(`
      INSERT INTO student_practice_progress (
        user_id, storage_key_suffix, content_json, updated_at
      ) VALUES (
        :userId, :storageKeySuffix, :contentJson, :updatedAt
      )
      ON CONFLICT(user_id, storage_key_suffix) DO UPDATE SET
        content_json = excluded.content_json,
        updated_at = excluded.updated_at
    `)
    .run({
      contentJson,
      storageKeySuffix: normalizedSuffix,
      updatedAt,
      userId,
    });

  return {
    state: parseStoredState(contentJson),
    storageKeySuffix: normalizedSuffix,
    updatedAt,
    userId,
  } satisfies StudentPracticeProgressRecord;
}

export async function clearStudentPracticeProgress(
  userId: string,
  storageKeySuffix: string | null | undefined,
) {
  const normalizedSuffix = normalizeStorageKeySuffix(storageKeySuffix);
  if (!normalizedSuffix) {
    return false;
  }

  const result = getDatabase()
    .prepare(`
      DELETE FROM student_practice_progress
      WHERE user_id = :userId AND storage_key_suffix = :storageKeySuffix
    `)
    .run({
      storageKeySuffix: normalizedSuffix,
      userId,
    });

  return result.changes > 0;
}
