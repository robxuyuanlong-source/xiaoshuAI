type TelemetryPrimitive = boolean | number | string | null;

export type TelemetryDetails = Record<string, unknown>;

const MAX_ARRAY_ITEMS = 6;
const MAX_STRING_LENGTH = 180;
const SENSITIVE_DETAIL_KEY = /^(password|passcode|token|api.?key|secret|authorization|conversation|messages?|attachments?|attachmentContent)$/i;

function truncateTelemetryString(value: string) {
  return value.length <= MAX_STRING_LENGTH
    ? value
    : `${value.slice(0, MAX_STRING_LENGTH).trim()}…`;
}

function normalizeTelemetryValue(value: unknown): TelemetryPrimitive | TelemetryPrimitive[] | undefined {
  if (value === null) {
    return null;
  }

  if (typeof value === 'string') {
    return truncateTelemetryString(value.replace(/\s+/g, ' ').trim());
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : String(value);
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_ITEMS)
      .flatMap((item) => {
        const normalized = normalizeTelemetryValue(item);
        if (normalized === undefined) {
          return [];
        }

        return Array.isArray(normalized) ? normalized : [normalized];
      });
  }

  if (value && typeof value === 'object') {
    try {
      return truncateTelemetryString(JSON.stringify(value));
    } catch {
      return '[unserializable object]';
    }
  }

  return undefined;
}

export function normalizeTelemetryDetails(details: TelemetryDetails) {
  return Object.fromEntries(
    Object.entries(details).flatMap(([key, value]) => {
      if (SENSITIVE_DETAIL_KEY.test(key)) {
        return [[key, '[REDACTED]']];
      }
      const normalized = normalizeTelemetryValue(value);
      return normalized === undefined ? [] : [[key, normalized]];
    }),
  );
}

export function getTelemetryErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return truncateTelemetryString(error.message.replace(/\s+/g, ' ').trim());
  }

  if (typeof error === 'string') {
    return truncateTelemetryString(error.replace(/\s+/g, ' ').trim());
  }

  return 'Unknown error';
}

export function isTelemetryEnabled() {
  return process.env.LOG_PERF === 'true';
}

export function createTelemetrySpan(name: string, details: TelemetryDetails = {}) {
  const startedAt = Date.now();
  const enabled = isTelemetryEnabled();
  const normalizedStartDetails = normalizeTelemetryDetails(details);

  if (enabled) {
    console.info(`[telemetry] ${name}:start`, normalizedStartDetails);
  }

  return {
    end(extraDetails: TelemetryDetails = {}) {
      if (!enabled) {
        return;
      }

      console.info(
        `[telemetry] ${name}:end`,
        normalizeTelemetryDetails({
          ...details,
          ...extraDetails,
          durationMs: Date.now() - startedAt,
        }),
      );
    },
    fail(error: unknown, extraDetails: TelemetryDetails = {}) {
      if (!enabled) {
        return;
      }

      console.warn(
        `[telemetry] ${name}:error`,
        normalizeTelemetryDetails({
          ...details,
          ...extraDetails,
          durationMs: Date.now() - startedAt,
          error: getTelemetryErrorMessage(error),
        }),
      );
    },
  };
}
