import path from 'node:path';

const databaseArgument = process.argv.find((argument) => argument.startsWith('--database='));
const databasePath = path.resolve(
  databaseArgument?.slice('--database='.length) || 'data/app.db',
);

// 这里只指定正常数据库，不设置 DEMO_MODE；种子数据会继续使用真实模型能力。
process.env.LEARNING_SYSTEM_DATABASE_PATH = databasePath;

const { DEMO_PASSWORD, DEMO_USERNAME, ensureDemoAccount } = await import(
  '../src/lib/demoAccount.ts'
);
const { seedCnnDemoLearningJourney } = await import(
  '../src/lib/demoCnnLearningJourney.ts'
);

const user = await ensureDemoAccount();
const summary = await seedCnnDemoLearningJourney(user.id);

console.info(`Normal database: ${databasePath}`);
console.info(`Demo account: ${DEMO_USERNAME} / ${DEMO_PASSWORD}`);
console.info(`CNN journey: ${summary.planTitle}`);
console.info(
  `Progress: ${summary.passedStageCount}/${summary.stageCount} stages passed; current stage: ${summary.currentStageTitle}`,
);
console.info(
  `Evidence: ${summary.assessmentCount} assessments; ${summary.chatSessionCount} chat sessions`,
);
console.info(
  `Agent trace: ${summary.agentWorkflowEventCount} simulated tool events (including one failed-then-retried step)`,
);

