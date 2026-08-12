import { NextRequest, NextResponse } from 'next/server';
import { buildPlantUmlUrl } from '@/lib/plantUml';

export const runtime = 'nodejs';

function normalizeFormat(value: string | null) {
  return value === 'png' ? 'png' : 'svg';
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get('code')?.trim();
  const format = normalizeFormat(searchParams.get('format'));

  if (!code) {
    return NextResponse.json({ error: 'Missing PlantUML code.' }, { status: 400 });
  }

  try {
    const response = await fetch(buildPlantUmlUrl(code, format), {
      headers: {
        Accept: format === 'png' ? 'image/png' : 'image/svg+xml',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`PlantUML upstream returned ${response.status}.`);
    }

    const contentType = response.headers.get('content-type') ||
      (format === 'png' ? 'image/png' : 'image/svg+xml');

    return new Response(response.body, {
      headers: {
        'Cache-Control': 'public, max-age=3600',
        'Content-Type': contentType,
      },
      status: 200,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown PlantUML render error.';

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
