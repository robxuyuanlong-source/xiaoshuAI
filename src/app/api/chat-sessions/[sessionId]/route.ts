import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  deleteUserChatSession,
  patchUserChatSessionMetadata,
  readUserChatSession,
  upsertUserChatSession,
} from '@/lib/serverChatSessionStore';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { sessionId } = await params;
    const session = await readUserChatSession(user.id, sessionId);
    if (!session) {
      return NextResponse.json({ error: '聊天会话不存在。' }, { status: 404 });
    }

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while loading chat session.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { session?: unknown };
    const { sessionId } = await params;
    const session = await upsertUserChatSession(user.id, {
      ...(body.session && typeof body.session === 'object' ? body.session : {}),
      id: sessionId,
    });

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while saving chat session.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { patch?: unknown };
    const { sessionId } = await params;
    const session = await patchUserChatSessionMetadata(
      user.id,
      sessionId,
      body.patch && typeof body.patch === 'object' ? body.patch : undefined,
    );

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while patching chat session.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { sessionId } = await params;
    const deleted = await deleteUserChatSession(user.id, sessionId);

    return NextResponse.json({ deleted });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while deleting chat session.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
