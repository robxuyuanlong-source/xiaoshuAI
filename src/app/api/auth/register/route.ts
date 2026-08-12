import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { setSessionCookie } from '@/lib/authSession';
import { createSessionForUser, createUser } from '@/lib/authStore';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.adultConfirmed !== true) {
      return NextResponse.json(
        { error: '本参赛版本仅面向年满 18 周岁的成人自学者。' },
        { status: 400 },
      );
    }
    const user = await createUser({
      adultConfirmed: true,
      username: body.username,
      displayName: body.displayName,
      password: body.password,
      role: 'learner',
    });
    const session = await createSessionForUser(user.id);

    await appendAuthAuditEntry({
      action: 'register',
      actor: user,
      summary: `${user.displayName} 注册学习账号`,
      target: user,
    });

    return setSessionCookie(
      NextResponse.json({ user }),
      session.id,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while registering.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
