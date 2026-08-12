import { createUser, getUserById, updateUser } from './authStore.ts';
import { getDatabase } from './database.ts';
import { createDemoLearningPlan } from './demoLearningPlan.ts';
import { createLearningDiagnosis, readLatestLearningDiagnosis } from './serverLearningDiagnosisStore.ts';
import { createLearningPlan, readLatestLearningPlan } from './serverLearningPlanStore.ts';

export const DEMO_USERNAME = 'adult-demo';
export const DEMO_PASSWORD = 'Demo@2026';

export async function ensureDemoAccount() {
  const existing = getDatabase()
    .prepare('SELECT id FROM users WHERE username = :username')
    .get<{ id: string }>({ username: DEMO_USERNAME });

  // 正式环境中的 Demo 账号会积累完整学习轨迹，重复登录不得重置其学习画像。
  if (existing) {
    const existingUser = await getUserById(existing.id);
    if (!existingUser) throw new Error('Demo 账号读取失败。');
    return existingUser;
  }

  const user = await createUser({
    adultConfirmed: true,
    canAccessStudio: true,
    displayName: '成人演示学习者',
    password: DEMO_PASSWORD,
    role: 'learner',
    username: DEMO_USERNAME,
  });
  if (!user) throw new Error('演示账号初始化失败。');

  const profile = await updateUser(user.id, {
    adultConfirmed: true,
    canAccessStudio: true,
    foundationLevel: 'refreshing',
    goalContext: '6 周内重建统计基础，能够独立阅读工作中的 A/B 测试报告。',
    learningDirection: 'statistics',
    password: DEMO_PASSWORD,
  });
  const diagnosis = await readLatestLearningDiagnosis(profile.id) ?? await createLearningDiagnosis(profile.id, {
    answers: { conceptConfidence: 1, practiceFluency: 1, transferConfidence: 0 },
    foundationLevel: profile.foundationLevel,
    goal: profile.goalContext,
    learningDirection: profile.learningDirection,
  });
  const existingPlan = await readLatestLearningPlan(profile.id);
  if (!existingPlan) {
    await createLearningPlan(profile.id, createDemoLearningPlan({
      currentLevel: diagnosis.result.summary,
      diagnosticSummary: diagnosis.result.recommendedStart,
      goal: profile.goalContext ?? '建立可验证的统计基础',
      weeklyHours: 5,
    }), { activate: true });
  }

  return profile;
}
