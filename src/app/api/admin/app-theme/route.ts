import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  isAppTheme,
  readAppTheme,
  saveAppTheme,
} from '@/lib/appTheme';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);

  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ theme: readAppTheme() });
}

export async function PATCH(req: NextRequest) {
  const user = await getRequestUser(req);

  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const payload = (await req.json().catch(() => null)) as {
    theme?: unknown;
  } | null;

  if (!isAppTheme(payload?.theme)) {
    return NextResponse.json(
      { error: '主题参数无效。' },
      { status: 400 },
    );
  }

  return NextResponse.json({ theme: saveAppTheme(payload.theme) });
}
