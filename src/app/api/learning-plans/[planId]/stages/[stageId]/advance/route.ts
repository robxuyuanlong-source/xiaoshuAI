import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { mergeLearningMemoryFromStageAdvance } from '@/lib/learningMemorySync';
import { advanceLearningPlanStage } from '@/lib/serverLearningPlanStore';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
  writeServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string; stageId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { planId, stageId } = await params;
    const plan = await advanceLearningPlanStage(user.id, planId, stageId);
    if (!plan) {
      throw new Error('学习计划不存在。');
    }

    const passedStage = plan.stages.find((stage) => stage.id === stageId);
    if (passedStage) {
      const ownerKey = getUserMemoryOwnerKey(user.id);
      const currentMemory = await readServerLearningMemory(ownerKey);
      await writeServerLearningMemory(
        ownerKey,
        mergeLearningMemoryFromStageAdvance(currentMemory, plan, passedStage),
      );
    }

    return NextResponse.json({ plan });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while advancing learning stage.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
