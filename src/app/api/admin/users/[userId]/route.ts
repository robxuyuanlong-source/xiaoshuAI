import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import { deleteUser, getUserById, updateUser } from '@/lib/authStore';

export const runtime = 'nodejs';

export async function PATCH(
  req: NextRequest,
  context: RouteContext<'/api/admin/users/[userId]'>,
) {
  const adminUser = await getRequestUser(req);
  if (!adminUser || adminUser.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { userId } = await context.params;
    const body = await req.json();
    if (
      adminUser.id === userId &&
      (body.role === 'learner' || body.isActive === false)
    ) {
      return NextResponse.json(
        { error: '不能禁用或降权当前登录管理员。' },
        { status: 400 },
      );
    }

    const previousUser = await getUserById(userId);
    const user = await updateUser(userId, {
      canAccessStudio: body.canAccessStudio,
      displayName: body.displayName,
      defaultPortal: body.defaultPortal,
      gradeLevel: body.gradeLevel,
      isActive: body.isActive,
      mathStage: body.mathStage,
      password: body.password,
      role: body.role,
    });
    const changedFields: string[] = [];

    if (previousUser && previousUser.displayName !== user.displayName) {
      changedFields.push('显示名');
    }

    if (previousUser && previousUser.role !== user.role) {
      changedFields.push('角色');
    }

    if (previousUser && previousUser.isActive !== user.isActive) {
      changedFields.push(user.isActive ? '重新启用账号' : '禁用账号');
    }

    if (previousUser && previousUser.canAccessStudio !== user.canAccessStudio) {
      changedFields.push(user.canAccessStudio ? '开通工作台权限' : '关闭工作台权限');
    }

    if (previousUser && previousUser.defaultPortal !== user.defaultPortal) {
      changedFields.push('默认首页');
    }

    if (previousUser && previousUser.mathStage !== user.mathStage) {
      changedFields.push('学段');
    }

    if (previousUser && previousUser.gradeLevel !== user.gradeLevel) {
      changedFields.push('年级');
    }

    if (typeof body.password === 'string' && body.password.trim()) {
      changedFields.push('重置密码');
    }

    await appendAuthAuditEntry({
      action: 'update_user',
      actor: adminUser,
      summary: `更新用户 ${user.displayName}（@${user.username}）：${changedFields.join('、') || '无字段变化'}`,
      target: user,
    });

    return NextResponse.json({ user });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while updating user.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: RouteContext<'/api/admin/users/[userId]'>,
) {
  const adminUser = await getRequestUser(req);
  if (!adminUser || adminUser.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { userId } = await context.params;
    if (adminUser.id === userId) {
      return NextResponse.json(
        { error: '不能删除当前登录管理员。' },
        { status: 400 },
      );
    }

    const targetUser = await getUserById(userId);
    await deleteUser(userId);
    await appendAuthAuditEntry({
      action: 'delete_user',
      actor: adminUser,
      summary: targetUser
        ? `删除用户 ${targetUser.displayName}（@${targetUser.username}）`
        : `删除用户 ${userId}`,
      target: targetUser,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while deleting user.';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
