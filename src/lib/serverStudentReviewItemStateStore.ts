import { getDatabase } from './database';
import type { StudentReviewItemState, StudentReviewItemStatus } from './studentReview';

function normalizeItemKey(value: string | null | undefined) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length > 180) {
    return null;
  }

  return normalized;
}

function normalizeStatus(value: string | null | undefined): StudentReviewItemStatus | null {
  return value === 'active' || value === 'completed' ? value : null;
}

export async function readStudentReviewItemStateMap(userId: string) {
  const rows = getDatabase()
    .prepare(`
      SELECT item_key, status, updated_at
      FROM student_review_item_states
      WHERE user_id = :userId
    `)
    .all<{ item_key: string; status: string; updated_at: number }>({ userId });

  return Object.fromEntries(
    rows
      .map((row) => {
        const itemKey = normalizeItemKey(row.item_key);
        const status = normalizeStatus(row.status);
        if (!itemKey || !status) {
          return null;
        }

        return [
          itemKey,
          {
            itemKey,
            status,
            updatedAt: row.updated_at,
          } satisfies StudentReviewItemState,
        ];
      })
      .filter(
        (
          entry,
        ): entry is [string, StudentReviewItemState] => entry !== null,
      ),
  );
}

export async function writeStudentReviewItemState(
  userId: string,
  itemKey: string,
  status: StudentReviewItemStatus,
) {
  const normalizedItemKey = normalizeItemKey(itemKey);
  const normalizedStatus = normalizeStatus(status);

  if (!normalizedItemKey || !normalizedStatus) {
    throw new Error('Invalid student review item state.');
  }

  const updatedAt = Date.now();

  if (normalizedStatus === 'active') {
    getDatabase()
      .prepare(`
        DELETE FROM student_review_item_states
        WHERE user_id = :userId AND item_key = :itemKey
      `)
      .run({
        itemKey: normalizedItemKey,
        userId,
      });

    return {
      itemKey: normalizedItemKey,
      status: normalizedStatus,
      updatedAt,
    } satisfies StudentReviewItemState;
  }

  getDatabase()
    .prepare(`
      INSERT INTO student_review_item_states (
        user_id, item_key, status, updated_at
      ) VALUES (
        :userId, :itemKey, :status, :updatedAt
      )
      ON CONFLICT(user_id, item_key) DO UPDATE SET
        status = excluded.status,
        updated_at = excluded.updated_at
    `)
    .run({
      itemKey: normalizedItemKey,
      status: normalizedStatus,
      updatedAt,
      userId,
    });

  return {
    itemKey: normalizedItemKey,
    status: normalizedStatus,
    updatedAt,
  } satisfies StudentReviewItemState;
}
