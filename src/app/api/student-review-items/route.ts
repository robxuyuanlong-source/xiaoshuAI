import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { writeStudentReviewItemState } from '@/lib/serverStudentReviewItemStateStore';

export const runtime = 'nodejs';

export async function PUT(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      itemKey?: unknown;
      status?: unknown;
    };
    const state = await writeStudentReviewItemState(
      user.id,
      typeof body.itemKey === 'string' ? body.itemKey : '',
      body.status === 'completed' ? 'completed' : 'active',
    );

    return NextResponse.json({ state });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Unknown error while saving student review item state.',
      },
      { status: 400 },
    );
  }
}
