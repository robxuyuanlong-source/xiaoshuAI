export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
export const MODEL_NAME_MAX_LENGTH = 120;
export const MODEL_PROFILE_NAME_MAX_LENGTH = 80;
export const MODEL_API_KEY_MAX_LENGTH = 500;
export const MODEL_BASE_URL_MAX_LENGTH = 300;
export const MODEL_REASONING_EFFORT_MAX_LENGTH = 20;
export const MODEL_REASONING_EFFORT_VALUES = [
  'none',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
] as const;

export type ModelConfigSource = 'profile' | 'legacy' | 'environment' | 'default';
export type ModelReasoningEffort =
  (typeof MODEL_REASONING_EFFORT_VALUES)[number];

export interface ModelConfigProfile {
  apiKeyMasked: string;
  baseUrl: string | null;
  createdAt: number;
  hasApiKey: boolean;
  id: string;
  model: string;
  name: string;
  reasoningEffort: ModelReasoningEffort | null;
  updatedAt: number;
}

export interface ModelConfigSnapshot {
  activeProfileId: string | null;
  apiKeyMasked: string | null;
  baseUrl: string | null;
  defaultModel: string;
  envApiKeyConfigured: boolean;
  envBaseUrl: string | null;
  envModel: string | null;
  envReasoningEffort: ModelReasoningEffort | null;
  legacyModel: string | null;
  model: string;
  profiles: ModelConfigProfile[];
  reasoningEffort: ModelReasoningEffort | null;
  source: ModelConfigSource;
}

export interface ModelProfilePayload {
  apiKey?: unknown;
  baseUrl?: unknown;
  id?: unknown;
  model?: unknown;
  name?: unknown;
  reasoningEffort?: unknown;
}

export function normalizeModelName(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  if (!normalized || normalized.length > MODEL_NAME_MAX_LENGTH) {
    return null;
  }

  if (!/^[\x21-\x7E]+$/.test(normalized)) {
    return null;
  }

  return normalized;
}

export function normalizeProfileName(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length > MODEL_PROFILE_NAME_MAX_LENGTH) {
    return null;
  }

  return normalized;
}

export function normalizeApiKey(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  if (!normalized || normalized.length > MODEL_API_KEY_MAX_LENGTH) {
    return null;
  }

  if (/\s/.test(normalized)) {
    return null;
  }

  return normalized;
}

export function normalizeBaseUrl(value: unknown) {
  if (value == null) {
    return null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  if (!normalized) {
    return null;
  }

  if (normalized.length > MODEL_BASE_URL_MAX_LENGTH) {
    return null;
  }

  try {
    const url = new URL(normalized);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
  } catch {
    return null;
  }

  return normalized.replace(/\/+$/, '');
}

export function normalizeReasoningEffort(value: unknown) {
  if (value == null) {
    return null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > MODEL_REASONING_EFFORT_MAX_LENGTH) {
    return null;
  }

  return MODEL_REASONING_EFFORT_VALUES.includes(
    normalized as ModelReasoningEffort,
  )
    ? (normalized as ModelReasoningEffort)
    : null;
}
