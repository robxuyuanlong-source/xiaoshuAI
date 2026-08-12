import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { setSessionCookie } from '@/lib/authSession';
import { authenticateUser, createSessionForUser } from '@/lib/authStore';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const user = await authenticateUser(body.username, body.password);
    const session = await createSessionForUser(user.id);
    await appendAuthAuditEntry({
      action: 'login',
      actor: user,
      summary: `${user.displayName} 登录系统`,
      target: user,
    });

    return setSessionCookie(
      NextResponse.json({ user }),
      session.id,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while logging in.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
