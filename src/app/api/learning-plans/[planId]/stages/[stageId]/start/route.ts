import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { startLearningPlanStage } from '@/lib/serverLearningPlanStore';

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
    const plan = await startLearningPlanStage(user.id, planId, stageId);

    return NextResponse.json({ plan });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while starting learning stage.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
