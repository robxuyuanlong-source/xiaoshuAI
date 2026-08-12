import path from 'node:path';

const databaseArgument = process.argv.find((argument) => argument.startsWith('--database='));
const databasePath = path.resolve(databaseArgument?.slice('--database='.length) || 'data/demo.db');
process.env.DEMO_MODE = 'true';
process.env.LEARNING_SYSTEM_DATABASE_PATH = databasePath;

const { DEMO_PASSWORD, DEMO_USERNAME, ensureDemoAccount } = await import('../src/lib/demoAccount.ts');
await ensureDemoAccount();
console.info(`Demo database: ${databasePath}`);
console.info(`Demo account: ${DEMO_USERNAME} / ${DEMO_PASSWORD}`);
