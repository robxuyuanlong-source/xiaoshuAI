import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { setSessionCookie } from '@/lib/authSession';
import {
  createSessionForUser,
  createUser,
  hasAnyAdminUser,
} from '@/lib/authStore';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    if (await hasAnyAdminUser()) {
      return NextResponse.json({ error: '管理员已初始化。' }, { status: 409 });
    }

    const body = await req.json();
    const user = await createUser({
      username: body.username,
      displayName: body.displayName,
      password: body.password,
      role: 'admin',
    });
    const session = await createSessionForUser(user.id);
    await appendAuthAuditEntry({
      action: 'setup_admin',
      actor: user,
      summary: `初始化系统管理员 ${user.displayName}（@${user.username}）`,
      target: user,
    });

    return setSessionCookie(
      NextResponse.json({ user }),
      session.id,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while setting up admin.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
