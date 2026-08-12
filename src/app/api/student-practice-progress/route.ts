import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { mergeLearningMemoryFromPracticeCompletion } from '@/lib/learningMemorySync';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
  writeServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import {
  clearStudentPracticeProgress,
  readStudentPracticeProgress,
  writeStudentPracticeProgress,
} from '@/lib/serverStudentPracticeProgressStore';
import { resolveStudentPracticeSyncState } from '@/lib/studentPracticeSync';
import { createStudentReviewItemKey } from '@/lib/studentReview';
import { writeStudentReviewItemState } from '@/lib/serverStudentReviewItemStateStore';

export const runtime = 'nodejs';

function getSuffixFromRequest(req: NextRequest, body?: { storageKeySuffix?: unknown }) {
  const bodySuffix =
    typeof body?.storageKeySuffix === 'string' ? body.storageKeySuffix : null;
  return bodySuffix ?? req.nextUrl.searchParams.get('suffix');
}

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const progress = await readStudentPracticeProgress(
    user.id,
    req.nextUrl.searchParams.get('suffix'),
  );

  return NextResponse.json({ progress });
}

export async function PUT(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      state?: unknown;
      storageKeySuffix?: unknown;
    };
    const storageKeySuffix = getSuffixFromRequest(req, body) ?? '';
    const previousProgress = await readStudentPracticeProgress(user.id, storageKeySuffix);
    const shouldSyncPracticeCompletion =
      storageKeySuffix === 'modes' || storageKeySuffix === 'recovery';
    const ownerKey = shouldSyncPracticeCompletion ? getUserMemoryOwnerKey(user.id) : null;
    const [learningMemory, learningPlan] =
      shouldSyncPracticeCompletion && ownerKey
        ? await Promise.all([
            readServerLearningMemory(ownerKey),
            readLatestLearningPlan(user.id),
          ])
        : [null, null];
    const practiceSync =
      shouldSyncPracticeCompletion && learningMemory
        ? resolveStudentPracticeSyncState({
            memory: learningMemory,
            nextState: body.state,
            plan: learningPlan,
            previousState: previousProgress?.state ?? null,
            storageKeySuffix,
          })
        : null;
    const progress = await writeStudentPracticeProgress(
      user.id,
      storageKeySuffix,
      practiceSync?.persistedState ?? body.state,
    );

    if (
      practiceSync &&
      learningMemory &&
      ownerKey &&
      (practiceSync.newlyCompletedTopics.length > 0 || practiceSync.reopenedTopics.length > 0)
    ) {
      await writeServerLearningMemory(
        ownerKey,
        mergeLearningMemoryFromPracticeCompletion(learningMemory, learningPlan, {
          completedWeakPoints: practiceSync.newlyCompletedTopics,
          reopenedWeakPoints: practiceSync.reopenedTopics,
        }),
      );
      await Promise.all(
        [
          ...practiceSync.newlyCompletedTopics.map((topic) => ({
            status: 'completed' as const,
            topic,
          })),
          ...practiceSync.reopenedTopics.map((topic) => ({
            status: 'active' as const,
            topic,
          })),
        ].map(({ topic, status }) =>
          writeStudentReviewItemState(
            user.id,
            createStudentReviewItemKey(topic),
            status,
          ),
        ),
      );
    }

    return NextResponse.json({ progress });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Unknown error while saving student practice progress.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await clearStudentPracticeProgress(user.id, req.nextUrl.searchParams.get('suffix'));
  return NextResponse.json({ ok: true });
}
