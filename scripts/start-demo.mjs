import { spawn } from 'node:child_process';
import path from 'node:path';

const databasePath = path.resolve('data/demo.db');
process.env.DEMO_MODE = 'true';
process.env.LEARNING_SYSTEM_DATABASE_PATH = databasePath;
const { ensureDemoAccount } = await import('../src/lib/demoAccount.ts');
await ensureDemoAccount();

const nextBin = path.resolve('node_modules/next/dist/bin/next');
const child = spawn(process.execPath, [nextBin, 'dev'], {
  env: { ...process.env, DEMO_MODE: 'true', LEARNING_SYSTEM_DATABASE_PATH: databasePath },
  stdio: 'inherit',
});
child.on('exit', (code) => process.exit(code ?? 0));
process.on('SIGINT', () => child.kill('SIGINT'));
