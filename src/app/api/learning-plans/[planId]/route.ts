import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { deleteLearningPlan } from '@/lib/serverLearningPlanStore';

export const runtime = 'nodejs';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { planId } = await params;
    const result = await deleteLearningPlan(user.id, planId);
    if (!result.didDelete) {
      return NextResponse.json({ error: '学习计划不存在。' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, plan: result.plan });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while deleting learning plan.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
