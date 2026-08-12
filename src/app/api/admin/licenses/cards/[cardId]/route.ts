import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import { revokeLicenseCard } from '@/lib/licenseAdminStore';

export const runtime = 'nodejs';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ cardId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { cardId } = await params;
    const body = await req.json().catch(() => ({}));
    if (body.status !== 'revoked') {
      return NextResponse.json({ error: '不支持的授权卡操作。' }, { status: 400 });
    }

    await revokeLicenseCard(cardId);
    await appendAuthAuditEntry({
      action: 'revoke_license_card',
      actor: user,
      summary: `禁用授权卡 ${cardId}`,
      target: user,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '禁用授权卡失败。';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
