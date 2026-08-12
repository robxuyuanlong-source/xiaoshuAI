import { extractJsonText } from './extractJsonText.ts';

export class StructuredModelOutputError extends Error {
  constructor(message = '模型返回的结构不合法。') {
    super(message);
    this.name = 'StructuredModelOutputError';
  }
}

function isRetryableModelError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const value = error as { code?: unknown; name?: unknown; status?: unknown };
  const status = Number(value.status);
  return status === 408 || status === 409 || status === 429 || status >= 500 ||
    value.code === 'ETIMEDOUT' || value.code === 'ECONNRESET' ||
    value.name === 'AbortError';
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function withModelRetry<T>(task: () => Promise<T>, attempts = 3) {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (!isRetryableModelError(error) || attempt === attempts - 1) throw error;
      await wait(200 * (attempt + 1));
    }
  }
  throw lastError;
}

export async function executeStructuredModel<T>(input: {
  generate: (repairInstruction: string | null) => Promise<string | null>;
  normalize: (value: unknown) => T | null;
}) {
  let repairInstruction: string | null = null;
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await withModelRetry(() => input.generate(repairInstruction));
      const normalized = input.normalize(JSON.parse(extractJsonText(raw)));
      if (!normalized) throw new StructuredModelOutputError();
      return normalized;
    } catch (error) {
      lastError = error;
      if (!(error instanceof SyntaxError || error instanceof StructuredModelOutputError) || attempt === 1) {
        throw error;
      }
      repairInstruction = '上次输出无法通过 JSON 结构校验。请重新完整输出合法 JSON，不要解释或使用代码块。';
    }
  }

  throw lastError;
}
