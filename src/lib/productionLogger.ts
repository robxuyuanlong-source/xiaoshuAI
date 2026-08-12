const MAX_LOG_TEXT = 240;
const SECRET_PATTERN = /(bearer\s+\S+|sk-[a-z0-9_-]+|api[_-]?key\s*[:=]\s*\S+)/gi;

function cleanText(value: unknown) {
  return String(value ?? '')
    .replace(SECRET_PATTERN, '[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_LOG_TEXT);
}

export function logProductionError(input: {
  context: Record<string, unknown>;
  error: unknown;
  method: string;
  path: string;
}) {
  if (process.env.NODE_ENV !== 'production' && process.env.LOG_ERRORS !== 'true') return;

  const error = input.error instanceof Error
    ? input.error as Error & { digest?: string }
    : new Error(String(input.error));
  console.error(JSON.stringify({
    context: input.context,
    digest: cleanText((error as Error & { digest?: string }).digest || error.name),
    event: 'server_request_error',
    message: cleanText(error.message),
    method: cleanText(input.method),
    path: cleanText(input.path.split('?')[0]),
    timestamp: new Date().toISOString(),
  }));
}
