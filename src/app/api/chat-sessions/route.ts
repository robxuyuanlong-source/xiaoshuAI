import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { listUserChatSessionListItems } from '@/lib/serverChatSessionStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const sessionSummaries = await listUserChatSessionListItems(user.id);
    return NextResponse.json({ sessionSummaries });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while loading chat sessions.';

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
