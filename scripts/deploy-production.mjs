/**
 * Builds and starts the single-instance production stack, then waits for the
 * application health check. Secrets remain in the operator-owned env file and
 * are never echoed by this script.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const composeFile = path.join(repositoryRoot, 'infra', 'compose.yaml');
const envArgument = process.argv.find((argument) => argument.startsWith('--env-file='));
const envFile = path.resolve(
  repositoryRoot,
  envArgument?.slice('--env-file='.length) || 'infra/deploy.env',
);
const skipBuild = process.argv.includes('--no-build');

function runDocker(argumentsList, options = {}) {
  const result = spawnSync('docker', argumentsList, {
    cwd: repositoryRoot,
    encoding: 'utf8',
    stdio: options.capture ? 'pipe' : 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(`Docker command failed with exit code ${result.status}.`);
  }
  return result;
}

function composeArguments(argumentsList) {
  return ['compose', '--env-file', envFile, '-f', composeFile, ...argumentsList];
}

function readAppContainerId() {
  const result = runDocker(composeArguments(['ps', '-q', 'app']), { capture: true });
  const containerId = result.stdout.trim();
  if (!containerId) throw new Error('The application container was not created.');
  return containerId;
}

function readHealthStatus(containerId) {
  const result = runDocker(
    ['inspect', '--format={{.State.Health.Status}}', containerId],
    { allowFailure: true, capture: true },
  );
  return result.status === 0 ? result.stdout.trim() : 'missing';
}

async function waitForHealthy(containerId, timeoutMs = 150_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const status = readHealthStatus(containerId);
    if (status === 'healthy') return;
    if (status === 'unhealthy' || status === 'missing') {
      throw new Error(`Application health status is ${status}.`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
  throw new Error('Timed out while waiting for the application health check.');
}

async function main() {
  if (!existsSync(envFile)) {
    throw new Error(`Missing ${envFile}. Create it from infra/deploy.env.example.`);
  }

  runDocker(composeArguments(['config', '--quiet']));
  const upArguments = ['up', '-d', ...(skipBuild ? [] : ['--build'])];
  runDocker(composeArguments(upArguments));

  try {
    await waitForHealthy(readAppContainerId());
    runDocker(composeArguments(['ps']));
    console.info('Production stack is healthy.');
  } catch (error) {
    runDocker(composeArguments(['ps']), { allowFailure: true });
    runDocker(composeArguments(['logs', '--tail=120', 'app', 'caddy']), {
      allowFailure: true,
    });
    throw error;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

