import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { updateUserChatSessionMessage } from '@/lib/serverChatSessionStore';

export const runtime = 'nodejs';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ messageId: string; sessionId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      patch?: {
        content?: unknown;
        structuredData?: unknown;
        updatedAt?: unknown;
      };
    };
    const { messageId, sessionId } = await params;
    const session = await updateUserChatSessionMessage(
      user.id,
      sessionId,
      messageId,
      body.patch ?? {},
    );

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while updating chat message.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
