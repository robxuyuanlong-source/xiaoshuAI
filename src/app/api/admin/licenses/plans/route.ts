import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import { createLicensePlan, listLicensePlans } from '@/lib/licenseAdminStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ plans: await listLicensePlans() });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const plan = await createLicensePlan(body);
    await appendAuthAuditEntry({
      action: 'create_license_plan',
      actor: user,
      summary: `创建授权套餐 ${plan.name}（${plan.durationDays} 天）`,
      target: user,
    });

    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '创建授权套餐失败。';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
