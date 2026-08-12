import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const standaloneRoot = path.resolve('.next/standalone');
if (!existsSync(standaloneRoot)) throw new Error('Standalone build output is missing.');
const staticTarget = path.join(standaloneRoot, '.next', 'static');
mkdirSync(path.dirname(staticTarget), { recursive: true });
cpSync(path.resolve('.next/static'), staticTarget, { force: true, recursive: true });
if (existsSync(path.resolve('public'))) {
  cpSync(path.resolve('public'), path.join(standaloneRoot, 'public'), { force: true, recursive: true });
}
console.info('Standalone static assets prepared.');
