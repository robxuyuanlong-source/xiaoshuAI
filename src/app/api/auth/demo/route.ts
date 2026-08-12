import { NextResponse } from 'next/server';
import { appendAuthAuditEntry } from '@/lib/authAudit';
import { setSessionCookie } from '@/lib/authSession';
import { createSessionForUser } from '@/lib/authStore';
import { ensureDemoAccount } from '@/lib/demoAccount';
import { seedCnnDemoLearningJourney } from '@/lib/demoCnnLearningJourney';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const user = await ensureDemoAccount();
    const plan = await readLatestLearningPlan(user.id);
    if (!plan?.title.includes('卷积神经网络')) {
      await seedCnnDemoLearningJourney(user.id);
    }
    const session = await createSessionForUser(user.id);
    await appendAuthAuditEntry({
      action: 'login',
      actor: user,
      summary: `${user.displayName} 使用 Demo 账号登录系统`,
      target: user,
    });
    return setSessionCookie(NextResponse.json({ user }), session.id);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Demo 账号登录失败。' },
      { status: 500 },
    );
  }
}
