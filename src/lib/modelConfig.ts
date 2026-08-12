import { createId } from './createId';
import { getDatabase } from './database';
import { decryptModelSecret, encryptModelSecret } from './modelConfigCrypto.ts';
import {
  DEFAULT_OPENAI_MODEL,
  normalizeApiKey,
  normalizeBaseUrl,
  normalizeModelName,
  normalizeProfileName,
  normalizeReasoningEffort,
  type ModelConfigProfile,
  type ModelConfigSnapshot,
  type ModelProfilePayload,
} from './modelConfigShared.ts';

const LEGACY_OPENAI_MODEL_KEY = 'openai_model';
const OPENAI_ACTIVE_PROFILE_KEY = 'openai_active_profile_id';
const OPENAI_PROFILES_KEY = 'openai_profiles_v1';

interface RuntimeModelConfigProfile {
  apiKey: string;
  baseUrl: string | null;
  createdAt: number;
  id: string;
  model: string;
  name: string;
  reasoningEffort: ModelConfigProfile['reasoningEffort'];
  updatedAt: number;
}

interface RuntimeModelConfig {
  activeProfileId: string | null;
  apiKey: string | null;
  baseUrl: string | null;
  defaultModel: string;
  envApiKey: string | null;
  envBaseUrl: string | null;
  envModel: string | null;
  envReasoningEffort: ModelConfigSnapshot['envReasoningEffort'];
  legacyModel: string | null;
  model: string;
  profiles: RuntimeModelConfigProfile[];
  reasoningEffort: ModelConfigSnapshot['reasoningEffort'];
  source: ModelConfigSnapshot['source'];
}

export {
  DEFAULT_OPENAI_MODEL,
  MODEL_API_KEY_MAX_LENGTH,
  MODEL_BASE_URL_MAX_LENGTH,
  MODEL_NAME_MAX_LENGTH,
  MODEL_PROFILE_NAME_MAX_LENGTH,
  MODEL_REASONING_EFFORT_MAX_LENGTH,
  MODEL_REASONING_EFFORT_VALUES,
  normalizeApiKey,
  normalizeBaseUrl,
  normalizeModelName,
  normalizeProfileName,
  normalizeReasoningEffort,
  type ModelConfigProfile,
  type ModelConfigSnapshot,
  type ModelConfigSource,
  type ModelProfilePayload,
  type ModelReasoningEffort,
} from './modelConfigShared.ts';

function readMetaValue(key: string) {
  const row = getDatabase()
    .prepare('SELECT value FROM app_meta WHERE key = :key')
    .get<{ value: string }>({ key });

  return row?.value ?? null;
}

function writeMetaValue(key: string, value: string) {
  getDatabase()
    .prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (:key, :value)')
    .run({ key, value });
}

function deleteMetaValue(key: string) {
  getDatabase()
    .prepare('DELETE FROM app_meta WHERE key = :key')
    .run({ key });
}

function parseProfileEntry(entry: unknown) {
  if (!entry || typeof entry !== 'object') return null;

  const value = entry as Record<string, unknown>;
  const id = typeof value.id === 'string' ? value.id : '';
  const name = normalizeProfileName(value.name);
  const model = normalizeModelName(value.model);
  const encryptedApiKey = typeof value.apiKeyCiphertext === 'string'
    ? value.apiKeyCiphertext
    : null;
  // Authentication or key errors must surface; silently dropping a profile
  // makes production look unconfigured and hides a recoverable deployment issue.
  const apiKey = normalizeApiKey(
    encryptedApiKey ? decryptModelSecret(encryptedApiKey) : value.apiKey,
  );
  if (!id || !name || !model || !apiKey) return null;

  const createdAt = typeof value.createdAt === 'number' ? value.createdAt : Date.now();
  return {
    needsMigration: !encryptedApiKey,
    profile: {
      apiKey,
      baseUrl: normalizeBaseUrl(value.baseUrl),
      createdAt,
      id,
      model,
      name,
      reasoningEffort: normalizeReasoningEffort(value.reasoningEffort),
      updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : createdAt,
    } satisfies RuntimeModelConfigProfile,
  };
}

function parseProfiles(rawValue: string | null) {
  if (!rawValue) return { needsMigration: false, profiles: [] as RuntimeModelConfigProfile[] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    return { needsMigration: false, profiles: [] as RuntimeModelConfigProfile[] };
  }
  if (!Array.isArray(parsed)) {
    return { needsMigration: false, profiles: [] as RuntimeModelConfigProfile[] };
  }

  const entries = parsed.map(parseProfileEntry).filter((entry) => entry !== null);
  return {
    needsMigration: entries.some((entry) => entry.needsMigration),
    profiles: entries.map((entry) => entry.profile),
  };
}

function readProfiles() {
  const parsed = parseProfiles(readMetaValue(OPENAI_PROFILES_KEY));
  if (parsed.needsMigration) saveProfiles(parsed.profiles);
  return parsed.profiles;
}

function saveProfiles(profiles: RuntimeModelConfigProfile[]) {
  const storedProfiles = profiles.map(({ apiKey, ...profile }) => ({
    ...profile,
    apiKeyCiphertext: encryptModelSecret(apiKey),
  }));
  writeMetaValue(OPENAI_PROFILES_KEY, JSON.stringify(storedProfiles));
}

function readActiveProfileId(profiles: RuntimeModelConfigProfile[]) {
  const activeProfileId = readMetaValue(OPENAI_ACTIVE_PROFILE_KEY);
  return profiles.some((profile) => profile.id === activeProfileId)
    ? activeProfileId
    : null;
}

function buildProfile(input: ModelProfilePayload, existing?: RuntimeModelConfigProfile) {
  const now = Date.now();
  const name = normalizeProfileName(input.name);
  const model = normalizeModelName(input.model);
  const apiKey = normalizeApiKey(input.apiKey) ?? existing?.apiKey ?? null;
  const baseUrl = normalizeBaseUrl(input.baseUrl);
  const reasoningEffort = normalizeReasoningEffort(input.reasoningEffort);

  if (!name) {
    throw new Error('配置名称不能为空。');
  }

  if (!model) {
    throw new Error('模型 ID 无效。');
  }

  if (!apiKey) {
    throw new Error('API Key 无效。');
  }

  return {
    apiKey,
    baseUrl,
    createdAt: existing?.createdAt ?? now,
    id: existing?.id ?? createId(),
    model,
    name,
    reasoningEffort,
    updatedAt: now,
  };
}

function readRuntimeModelConfig(): RuntimeModelConfig {
  const profiles = readProfiles();
  const activeProfileId = readActiveProfileId(profiles);
  const activeProfile = profiles.find((profile) => profile.id === activeProfileId);
  const envApiKey = normalizeApiKey(process.env.OPENAI_API_KEY);
  const envBaseUrl = normalizeBaseUrl(process.env.OPENAI_BASE_URL);
  const envModel = normalizeModelName(process.env.OPENAI_MODEL);
  const envReasoningEffort = normalizeReasoningEffort(
    process.env.OPENAI_REASONING_EFFORT,
  );
  const legacyModel = normalizeModelName(readMetaValue(LEGACY_OPENAI_MODEL_KEY));

  if (activeProfile) {
    return {
      activeProfileId: activeProfile.id,
      apiKey: activeProfile.apiKey,
      baseUrl: activeProfile.baseUrl,
      defaultModel: DEFAULT_OPENAI_MODEL,
      envApiKey,
      envBaseUrl,
      envModel,
      envReasoningEffort,
      legacyModel,
      model: activeProfile.model,
      profiles,
      reasoningEffort: activeProfile.reasoningEffort,
      source: 'profile',
    };
  }

  if (legacyModel) {
    return {
      activeProfileId: null,
      apiKey: envApiKey,
      baseUrl: envBaseUrl,
      defaultModel: DEFAULT_OPENAI_MODEL,
      envApiKey,
      envBaseUrl,
      envModel,
      envReasoningEffort,
      legacyModel,
      model: legacyModel,
      profiles,
      reasoningEffort: envReasoningEffort,
      source: 'legacy',
    };
  }

  if (envApiKey || envBaseUrl || envModel || envReasoningEffort) {
    return {
      activeProfileId: null,
      apiKey: envApiKey,
      baseUrl: envBaseUrl,
      defaultModel: DEFAULT_OPENAI_MODEL,
      envApiKey,
      envBaseUrl,
      envModel,
      envReasoningEffort,
      legacyModel,
      model: envModel ?? DEFAULT_OPENAI_MODEL,
      profiles,
      reasoningEffort: envReasoningEffort,
      source: 'environment',
    };
  }

  return {
    activeProfileId: null,
    apiKey: null,
    baseUrl: null,
    defaultModel: DEFAULT_OPENAI_MODEL,
    envApiKey: null,
    envBaseUrl: null,
    envModel: null,
    envReasoningEffort: null,
    legacyModel,
    model: DEFAULT_OPENAI_MODEL,
    profiles,
    reasoningEffort: null,
    source: 'default',
  };
}

function maskApiKey(apiKey: string | null) {
  if (!apiKey) return null;
  return `••••${apiKey.slice(-4)}`;
}

function toPublicSnapshot(config: RuntimeModelConfig): ModelConfigSnapshot {
  return {
    activeProfileId: config.activeProfileId,
    apiKeyMasked: maskApiKey(config.apiKey),
    baseUrl: config.baseUrl,
    defaultModel: config.defaultModel,
    envApiKeyConfigured: Boolean(config.envApiKey),
    envBaseUrl: config.envBaseUrl,
    envModel: config.envModel,
    envReasoningEffort: config.envReasoningEffort,
    legacyModel: config.legacyModel,
    model: config.model,
    profiles: config.profiles.map(({ apiKey, ...profile }) => ({
      ...profile,
      apiKeyMasked: maskApiKey(apiKey) ?? '未配置',
      hasApiKey: Boolean(apiKey),
    })),
    reasoningEffort: config.reasoningEffort,
    source: config.source,
  };
}

/** 返回仅供管理界面使用的脱敏快照，绝不把模型凭据传给客户端。 */
export function readModelConfig() {
  return toPublicSnapshot(readRuntimeModelConfig());
}

export function readOpenAIClientConfig() {
  const config = readRuntimeModelConfig();

  return {
    apiKey: config.apiKey,
    baseURL: config.baseUrl ?? undefined,
    model: config.model,
    reasoningEffort: config.reasoningEffort,
    source: config.source,
  };
}

export function readOpenAIChatCompletionConfig() {
  const config = readRuntimeModelConfig();

  return {
    model: config.model,
    ...(config.reasoningEffort
      ? { reasoning_effort: config.reasoningEffort }
      : {}),
  };
}

export function readOpenAIModel() {
  return readRuntimeModelConfig().model;
}

export function saveModelProfile(input: ModelProfilePayload, activate = true) {
  const profiles = readProfiles();
  const incomingId = typeof input.id === 'string' ? input.id : null;
  const existing = incomingId
    ? profiles.find((profile) => profile.id === incomingId)
    : undefined;

  if (incomingId && !existing) {
    throw new Error('配置不存在。');
  }

  const profile = buildProfile(input, existing);
  const nextProfiles = existing
    ? profiles.map((item) => (item.id === profile.id ? profile : item))
    : [profile, ...profiles];

  saveProfiles(nextProfiles);
  if (activate) {
    writeMetaValue(OPENAI_ACTIVE_PROFILE_KEY, profile.id);
  }

  return readModelConfig();
}

export function setActiveModelProfile(profileId: unknown) {
  if (typeof profileId !== 'string') {
    throw new Error('配置不存在。');
  }

  const profiles = readProfiles();
  if (!profiles.some((profile) => profile.id === profileId)) {
    throw new Error('配置不存在。');
  }

  writeMetaValue(OPENAI_ACTIVE_PROFILE_KEY, profileId);
  return readModelConfig();
}

export function clearActiveModelProfile() {
  deleteMetaValue(OPENAI_ACTIVE_PROFILE_KEY);
  return readModelConfig();
}

export function deleteModelProfile(profileId: unknown) {
  if (typeof profileId !== 'string') {
    throw new Error('配置不存在。');
  }

  const profiles = readProfiles();
  const nextProfiles = profiles.filter((profile) => profile.id !== profileId);
  if (nextProfiles.length === profiles.length) {
    throw new Error('配置不存在。');
  }

  saveProfiles(nextProfiles);
  if (readMetaValue(OPENAI_ACTIVE_PROFILE_KEY) === profileId) {
    deleteMetaValue(OPENAI_ACTIVE_PROFILE_KEY);
  }

  return readModelConfig();
}

export function saveOpenAIModel(model: unknown) {
  const normalized = normalizeModelName(model);
  if (!normalized) {
    throw new Error('模型名称无效。');
  }

  writeMetaValue(LEGACY_OPENAI_MODEL_KEY, normalized);
  return readModelConfig();
}

export function clearOpenAIModelOverride() {
  deleteMetaValue(LEGACY_OPENAI_MODEL_KEY);
  return readModelConfig();
}
