import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import { createUser, listUsers } from '@/lib/authStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ users: await listUsers() });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const createdUser = await createUser({
      canAccessStudio: body.canAccessStudio,
      username: body.username,
      displayName: body.displayName,
      password: body.password,
      role: body.role === 'admin' ? 'admin' : 'learner',
    });
    await appendAuthAuditEntry({
      action: 'create_user',
      actor: user,
      summary: `创建${createdUser.role === 'admin' ? '管理员' : '学习用户'} ${createdUser.displayName}（@${createdUser.username}）${
        createdUser.role === 'learner'
          ? createdUser.canAccessStudio
            ? '，已开通 AI 工作台'
            : '，仅开放学习首页'
          : ''
      }`,
      target: createdUser,
    });

    return NextResponse.json({ user: createdUser }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while creating user.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
