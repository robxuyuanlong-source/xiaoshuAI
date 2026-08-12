import { createHash } from 'node:crypto';
import { getDatabase } from './database.ts';

export class IdempotencyConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IdempotencyConflictError';
  }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function createRequestHash(value: unknown) {
  return createHash('sha256').update(stableStringify(value)).digest('hex');
}

export function normalizeIdempotencyKey(value: string | null) {
  const key = value?.trim();
  return key && /^[a-zA-Z0-9_.:-]{8,120}$/.test(key) ? key : null;
}

export async function runIdempotentOperation<T>(input: {
  execute: () => Promise<T>;
  idempotencyKey: string | null;
  operation: string;
  payload: unknown;
  userId: string;
}) {
  if (!input.idempotencyKey) return { cached: false, result: await input.execute() };

  const db = getDatabase();
  const requestHash = createRequestHash(input.payload);
  const inserted = db.prepare(`
    INSERT OR IGNORE INTO operation_idempotency (
      user_id, operation, idempotency_key, request_hash, response_json, status, updated_at
    ) VALUES (
      :userId, :operation, :idempotencyKey, :requestHash, NULL, 'running', :updatedAt
    )
  `).run({
    idempotencyKey: input.idempotencyKey,
    operation: input.operation,
    requestHash,
    updatedAt: Date.now(),
    userId: input.userId,
  });

  if (inserted.changes === 0) {
    const current = db.prepare(`
      SELECT request_hash, response_json, status
      FROM operation_idempotency
      WHERE user_id = :userId AND operation = :operation
        AND idempotency_key = :idempotencyKey
    `).get<{ request_hash: string; response_json: string | null; status: string }>({
      idempotencyKey: input.idempotencyKey,
      operation: input.operation,
      userId: input.userId,
    });
    if (!current || current.request_hash !== requestHash) {
      throw new IdempotencyConflictError('同一幂等键不能用于不同请求。');
    }
    if (current.status === 'completed' && current.response_json) {
      return { cached: true, result: JSON.parse(current.response_json) as T };
    }
    throw new IdempotencyConflictError('相同操作正在处理中，请勿重复提交。');
  }

  try {
    const result = await input.execute();
    db.prepare(`
      UPDATE operation_idempotency
      SET response_json = :responseJson, status = 'completed', updated_at = :updatedAt
      WHERE user_id = :userId AND operation = :operation
        AND idempotency_key = :idempotencyKey
    `).run({
      idempotencyKey: input.idempotencyKey,
      operation: input.operation,
      responseJson: JSON.stringify(result),
      updatedAt: Date.now(),
      userId: input.userId,
    });
    return { cached: false, result };
  } catch (error) {
    db.prepare(`
      DELETE FROM operation_idempotency
      WHERE user_id = :userId AND operation = :operation
        AND idempotency_key = :idempotencyKey
    `).run({
      idempotencyKey: input.idempotencyKey,
      operation: input.operation,
      userId: input.userId,
    });
    throw error;
  }
}
