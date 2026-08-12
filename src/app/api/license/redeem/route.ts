import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import { redeemLicenseCode } from '@/lib/licenseEntitlementStore';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = await redeemLicenseCode(user.id, body.code);

    await appendAuthAuditEntry({
      action: 'redeem_license',
      actor: user,
      summary: `${user.displayName} 兑换授权码并开通 ${result.plan.name}`,
      target: user,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '授权码兑换失败，请稍后再试。';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
