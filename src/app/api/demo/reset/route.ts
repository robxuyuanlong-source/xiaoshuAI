import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { DEMO_USERNAME } from '@/lib/demoAccount';
import { seedCnnDemoLearningJourney } from '@/lib/demoCnnLearningJourney';

export const runtime = 'nodejs';

/** 仅允许内置 Demo 账号重建自己的模拟学习数据，禁止影响其他正式学习者。 */
export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.username !== DEMO_USERNAME) {
    return NextResponse.json({ error: '仅 Demo 账号可以恢复演示数据。' }, { status: 403 });
  }

  try {
    const summary = await seedCnnDemoLearningJourney(user.id);
    return NextResponse.json({ summary });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '恢复演示数据失败。' },
      { status: 500 },
    );
  }
}
