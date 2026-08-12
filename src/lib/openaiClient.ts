import OpenAI from 'openai';
import { readOpenAIClientConfig } from './modelConfig.ts';

const DEFAULT_OPENAI_TIMEOUT_MS = 180_000;
const DEFAULT_OPENAI_MAX_RETRIES = 0;

function parsePositiveIntegerEnv(name: string, fallback: number) {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function getOpenAIClient(
  runtimeConfig = readOpenAIClientConfig(),
) {
  return new OpenAI({
    apiKey: runtimeConfig.apiKey ?? undefined,
    baseURL: runtimeConfig.baseURL,
    maxRetries: parsePositiveIntegerEnv(
      'OPENAI_MAX_RETRIES',
      DEFAULT_OPENAI_MAX_RETRIES,
    ),
    timeout: parsePositiveIntegerEnv(
      'OPENAI_TIMEOUT_MS',
      DEFAULT_OPENAI_TIMEOUT_MS,
    ),
  });
}

export function assertOpenAIConfigured() {
  if (!readOpenAIClientConfig().apiKey) {
    throw new Error('Missing OpenAI API key. Please configure it in admin model settings or OPENAI_API_KEY.');
  }
}
