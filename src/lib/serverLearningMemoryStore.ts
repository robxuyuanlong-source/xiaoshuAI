import { getDatabase } from './database';
import { createEmptyLearningMemory, normalizeLearningMemory } from './learningMemory';

function normalizeMemoryOwnerKey(value: string | null | undefined) {
  if (!value || !/^[a-z0-9_-]{8,80}$/.test(value)) {
    return null;
  }

  return value;
}

export function getUserMemoryOwnerKey(userId: string) {
  const ownerKey = normalizeMemoryOwnerKey(`user-${userId}`);
  if (!ownerKey) {
    throw new Error('Invalid user id for memory owner key.');
  }

  return ownerKey;
}

export async function readServerLearningMemory(ownerKey: string | null | undefined) {
  const normalizedKey = normalizeMemoryOwnerKey(ownerKey);
  if (!normalizedKey) {
    return createEmptyLearningMemory();
  }

  const row = getDatabase()
    .prepare(`
      SELECT content_json
      FROM learning_memories
      WHERE owner_key = :ownerKey
    `)
    .get<{ content_json: string }>({ ownerKey: normalizedKey });

  if (!row?.content_json) {
    return createEmptyLearningMemory();
  }

  try {
    return normalizeLearningMemory(JSON.parse(row.content_json));
  } catch {
    return createEmptyLearningMemory();
  }
}

export async function writeServerLearningMemory(ownerKey: string, memory: unknown) {
  const normalizedKey = normalizeMemoryOwnerKey(ownerKey);
  if (!normalizedKey) {
    throw new Error('Invalid memory owner key.');
  }

  const normalizedMemory = normalizeLearningMemory({
    ...normalizeLearningMemory(memory),
    updatedAt: Date.now(),
  });

  getDatabase()
    .prepare(`
      INSERT INTO learning_memories (owner_key, content_json, updated_at)
      VALUES (:ownerKey, :contentJson, :updatedAt)
      ON CONFLICT(owner_key) DO UPDATE SET
        content_json = excluded.content_json,
        updated_at = excluded.updated_at
    `)
    .run({
      ownerKey: normalizedKey,
      contentJson: JSON.stringify(normalizedMemory),
      updatedAt: normalizedMemory.updatedAt,
    });

  return normalizedMemory;
}

export async function clearServerLearningMemory(ownerKey: string | null | undefined) {
  const normalizedKey = normalizeMemoryOwnerKey(ownerKey);
  if (!normalizedKey) {
    return createEmptyLearningMemory();
  }

  getDatabase()
    .prepare('DELETE FROM learning_memories WHERE owner_key = :ownerKey')
    .run({ ownerKey: normalizedKey });

  return createEmptyLearningMemory();
}
