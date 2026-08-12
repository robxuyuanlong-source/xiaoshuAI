import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { updateUser } from '@/lib/authStore';
import { runAgentTool } from '@/lib/serverAgentWorkflowStore';
import {
  createLearningDiagnosis,
  readLatestLearningDiagnosis,
} from '@/lib/serverLearningDiagnosisStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ diagnosis: await readLatestLearningDiagnosis(user.id) });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    if (!user.adultConfirmedAt && body.adultConfirmed !== true) {
      return NextResponse.json({ error: '请确认已年满 18 周岁。' }, { status: 400 });
    }
    const profile = await updateUser(user.id, {
      adultConfirmed: body.adultConfirmed,
      foundationLevel: body.foundationLevel,
      goalContext: body.goal,
      learningDirection: body.learningDirection,
    });
    const { result: diagnosis, workflowId } = await runAgentTool({
      execute: () => createLearningDiagnosis(user.id, body),
      payload: body,
      step: 'diagnosing',
      toolName: 'diagnosis.score',
      userId: user.id,
      workflowType: 'learning_cycle',
    });
    return NextResponse.json({ diagnosis, profile, workflowId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '基线诊断失败。' },
      { status: 400 },
    );
  }
}
