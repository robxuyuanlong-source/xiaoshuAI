import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { appendUserChatSessionMessage } from '@/lib/serverChatSessionStore';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      message?: unknown;
      sessionPatch?: unknown;
    };
    const { sessionId } = await params;
    const session = await appendUserChatSessionMessage(user.id, sessionId, body.message, {
      sessionPatch:
        body.sessionPatch && typeof body.sessionPatch === 'object'
          ? body.sessionPatch
          : undefined,
    });

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while appending chat message.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
