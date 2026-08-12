import { NextRequest, NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { getRequestUser } from '@/lib/authSession';
import { generateLicenseCards, listRecentLicenseCards } from '@/lib/licenseAdminStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ cards: await listRecentLicenseCards() });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const cards = await generateLicenseCards({
      ...body,
      createdBy: user.id,
    });
    await appendAuthAuditEntry({
      action: 'generate_license_cards',
      actor: user,
      summary: `生成 ${cards.length} 张授权卡${
        cards[0] ? `（${cards[0].planName}）` : ''
      }`,
      target: user,
    });

    return NextResponse.json({ cards }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '生成授权卡失败。';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
