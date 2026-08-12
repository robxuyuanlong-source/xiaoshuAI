/**
 * Guards the production deployment contract: the runtime is unprivileged,
 * SQLite is persistent, secrets are injected at runtime, and local data is
 * excluded from both Docker images and the competition source archive.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

async function readRepositoryFile(relativePath) {
  return readFile(new URL(`../${relativePath}`, import.meta.url), 'utf8');
}

test('Docker runtime uses standalone output and an unprivileged user', async () => {
  const dockerfile = await readRepositoryFile('Dockerfile');
  assert.match(dockerfile, /FROM node:22-bookworm-slim AS runner/);
  assert.match(dockerfile, /COPY --from=builder .*\.next\/standalone/);
  assert.match(dockerfile, /USER node/);
  assert.match(dockerfile, /\/api\/health/);
});

test('Compose keeps SQLite persistent and requires production secrets', async () => {
  const compose = await readRepositoryFile('infra/compose.yaml');
  assert.match(compose, /LEARNING_SYSTEM_DATABASE_PATH: \/app\/data\/app\.db/);
  assert.match(compose, /app-data:\/app\/data/);
  assert.match(compose, /MODEL_CONFIG_ENCRYPTION_KEY: \$\{MODEL_CONFIG_ENCRYPTION_KEY:\?/);
  assert.match(compose, /OPENAI_API_KEY: \$\{OPENAI_API_KEY:\?/);
  assert.match(compose, /condition: service_healthy/);
});

test('Docker context and source archive exclude runtime data', async () => {
  const dockerIgnore = await readRepositoryFile('.dockerignore');
  const gitIgnore = await readRepositoryFile('.gitignore');
  const packagingScript = await readRepositoryFile('scripts/create-competition-package.ps1');
  for (const requiredPattern of ['.runtime', 'data/*.db', '.env*', 'infra/deploy.env', 'output']) {
    assert.ok(dockerIgnore.split(/\r?\n/).includes(requiredPattern));
  }
  assert.ok(gitIgnore.split(/\r?\n/).includes('/infra/deploy.env'));
  assert.match(packagingScript, /\$infrastructureFiles = @\('Caddyfile', 'compose\.yaml', 'deploy\.env\.example'\)/);
  assert.match(packagingScript, /'\.dockerignore'/);
  assert.match(packagingScript, /'Dockerfile'/);
  assert.doesNotMatch(packagingScript, /\$infrastructureFiles[^\r\n]*deploy\.env'/);
});

test('Packaging leaves no staging tree behind and gitignore covers local scratch files', async () => {
  const gitIgnore = await readRepositoryFile('.gitignore');
  const packagingScript = await readRepositoryFile('scripts/create-competition-package.ps1');
  const gitIgnoreLines = gitIgnore.split(/\r?\n/);

  assert.match(packagingScript, /finally \{/);
  assert.match(packagingScript, /Remove-Item -LiteralPath \$stagingRoot -Recurse -Force -ErrorAction SilentlyContinue/);
  for (const requiredPattern of ['/tmp/', '/.codex-*', '/*.png', '/.claude/', '/.qoder/']) {
    assert.ok(
      gitIgnoreLines.includes(requiredPattern),
      `.gitignore 应包含 ${requiredPattern}，否则本地调试产物会进入仓库`,
    );
  }
  assert.equal(
    gitIgnoreLines.filter((line) => line === '/infra/deploy.env').length,
    1,
    '/infra/deploy.env 不应重复声明',
  );
});

test('Only one Next.js config file exists so the packaged source matches the repository', async () => {
  const packagingScript = await readRepositoryFile('scripts/create-competition-package.ps1');
  assert.match(packagingScript, /'next\.config\.ts'/);
  assert.doesNotMatch(packagingScript, /'next\.config\.js'/);

  // next 的 CONFIG_FILES 顺序为 js → mjs → ts，同时存在两份会让仓库和交付包加载不同文件。
  await assert.rejects(() => readRepositoryFile('next.config.js'));
  await assert.doesNotReject(() => readRepositoryFile('next.config.ts'));
});
