import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import {
  deleteUnusedLicensePlan,
  setLicensePlanActive,
} from '@/lib/licensePlanAdminStore';

export const runtime = 'nodejs';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { planId } = await params;
    const body = await req.json();
    if (typeof body.isActive !== 'boolean') {
      return NextResponse.json({ error: '缺少套餐启用状态。' }, { status: 400 });
    }

    const result = await setLicensePlanActive(planId, body.isActive);
    await appendAuthAuditEntry({
      action: 'update_license_plan',
      actor: user,
      summary: `${body.isActive ? '启用' : '停用'}授权套餐 ${result.planName}`,
      target: user,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : '更新套餐失败。';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { planId } = await params;
    const result = await deleteUnusedLicensePlan(planId);
    await appendAuthAuditEntry({
      action: 'delete_license_plan',
      actor: user,
      summary: `删除未使用的授权套餐 ${result.planName}`,
      target: user,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : '删除套餐失败。';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
