import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { clearSessionCookie, getRequestUser } from '@/lib/authSession';
import { deleteUser, updateUser } from '@/lib/authStore';

export const runtime = 'nodejs';

export async function PATCH(req: NextRequest) {
  const currentUser = await getRequestUser(req);
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const user = await updateUser(currentUser.id, {
      displayName: body.displayName,
      defaultPortal: body.defaultPortal,
      gradeLevel: body.gradeLevel,
      mathStage: body.mathStage,
      adultConfirmed: body.adultConfirmed,
      foundationLevel: body.foundationLevel,
      learningDirection: body.learningDirection,
      goalContext: body.goalContext,
      password: body.password,
    });
    const changes: string[] = [];

    if (currentUser.displayName !== user.displayName) {
      changes.push('显示名');
    }

    if (typeof body.password === 'string' && body.password.trim()) {
      changes.push('密码');
    }

    if (currentUser.defaultPortal !== user.defaultPortal) {
      changes.push('默认首页');
    }

    if (currentUser.mathStage !== user.mathStage) {
      changes.push('学段');
    }

    if (currentUser.gradeLevel !== user.gradeLevel) {
      changes.push('年级');
    }

    if (currentUser.foundationLevel !== user.foundationLevel) {
      changes.push('当前基础');
    }

    if (currentUser.learningDirection !== user.learningDirection) {
      changes.push('学习方向');
    }

    if (currentUser.goalContext !== user.goalContext) {
      changes.push('能力目标');
    }

    await appendAuthAuditEntry({
      action: 'profile_update',
      actor: user,
      summary: `${user.displayName} 更新个人资料：${changes.join('、') || '无字段变化'}`,
      target: user,
    });

    return NextResponse.json({ user });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while updating profile.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const currentUser = await getRequestUser(req);
  if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json() as { confirmation?: unknown };
    if (body.confirmation !== '删除我的账号') {
      return NextResponse.json({ error: '请输入“删除我的账号”以确认。' }, { status: 400 });
    }
    await deleteUser(currentUser.id);
    return clearSessionCookie(NextResponse.json({ deleted: true }));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '删除账号失败。' },
      { status: 400 },
    );
  }
}
