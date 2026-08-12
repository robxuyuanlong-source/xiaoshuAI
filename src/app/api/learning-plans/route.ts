import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  createLearningPlan,
  readLatestLearningPlan,
} from '@/lib/serverLearningPlanStore';
import { IdempotencyConflictError, normalizeIdempotencyKey, runIdempotentOperation } from '@/lib/idempotency';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const plan = await readLatestLearningPlan(user.id);
    return NextResponse.json({ plan });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while loading learning plan.';

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      activate?: boolean;
      draft?: unknown;
    };
    const operation = await runIdempotentOperation({
      idempotencyKey: normalizeIdempotencyKey(req.headers.get('Idempotency-Key')),
      operation: 'learning_plan_save',
      payload: body,
      userId: user.id,
      execute: () => createLearningPlan(user.id, body.draft, {
        activate: body.activate !== false,
      }),
    });
    return NextResponse.json({ cached: operation.cached, plan: operation.result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while saving learning plan.';

    return NextResponse.json(
      { error: message },
      { status: error instanceof IdempotencyConflictError ? 409 : 400 },
    );
  }
}
