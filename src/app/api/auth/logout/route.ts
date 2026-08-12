import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import {
  AUTH_SESSION_COOKIE,
  clearSessionCookie,
  getRequestUser,
} from '@/lib/authSession';
import { deleteSession } from '@/lib/authStore';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  await deleteSession(req.cookies.get(AUTH_SESSION_COOKIE)?.value);
  if (user) {
    await appendAuthAuditEntry({
      action: 'logout',
      actor: user,
      summary: `${user.displayName} 退出系统`,
      target: user,
    });
  }

  return clearSessionCookie(NextResponse.json({ ok: true }));
}
