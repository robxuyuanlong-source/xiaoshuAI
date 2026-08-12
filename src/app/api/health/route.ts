import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { assertOpenAIConfigured } from '@/lib/openaiClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const startedAt = Date.now();
  try {
    const database = getDatabase().prepare('SELECT 1 AS value').get<{ value: number }>();
    let model: 'configured' | 'demo' | 'unconfigured' = 'unconfigured';
    if (process.env.DEMO_MODE === 'true') {
      model = 'demo';
    } else {
      try {
        assertOpenAIConfigured();
        model = 'configured';
      } catch {
        model = 'unconfigured';
      }
    }

    return NextResponse.json({
      checks: { database: database?.value === 1 ? 'ok' : 'error', model },
      latencyMs: Date.now() - startedAt,
      status: database?.value === 1 ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    }, { status: database?.value === 1 ? 200 : 503 });
  } catch {
    return NextResponse.json({
      checks: { database: 'error', model: 'unknown' },
      status: 'error',
      timestamp: new Date().toISOString(),
    }, { status: 503 });
  }
}
