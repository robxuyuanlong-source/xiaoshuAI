import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('modelConfig manages environment fallback and saved provider profiles', async () => {
  const previousCwd = process.cwd();
  const previousEnv = {
    apiKey: process.env.OPENAI_API_KEY,
    baseUrl: process.env.OPENAI_BASE_URL,
    encryptionKey: process.env.MODEL_CONFIG_ENCRYPTION_KEY,
    model: process.env.OPENAI_MODEL,
    nodeEnv: process.env.NODE_ENV,
    reasoningEffort: process.env.OPENAI_REASONING_EFFORT,
  };
  const tempDir = mkdtempSync(path.join(tmpdir(), 'model-config-'));

  try {
    process.chdir(tempDir);
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_BASE_URL;
    delete process.env.OPENAI_MODEL;
    delete process.env.OPENAI_REASONING_EFFORT;
    delete process.env.MODEL_CONFIG_ENCRYPTION_KEY;
    globalThis.__learningSystemDb__ = undefined;

    const cryptoModule = await import(createImportUrl('../src/lib/modelConfigCrypto.ts'));
    const encryptedLocalSecret = cryptoModule.encryptModelSecret('portable-secret');
    const localKey = readFileSync(
      path.join(tempDir, '.runtime', 'model-config.key'),
      'utf8',
    ).trim();
    process.env.NODE_ENV = 'production';
    process.env.MODEL_CONFIG_ENCRYPTION_KEY = `base64:${localKey}`;
    assert.equal(cryptoModule.decryptModelSecret(encryptedLocalSecret), 'portable-secret');
    process.env.NODE_ENV = previousEnv.nodeEnv;
    process.env.MODEL_CONFIG_ENCRYPTION_KEY = 'test-only-model-config-key';

    const modelModule = await import(createImportUrl('../src/lib/modelConfig.ts'));
    const {
      DEFAULT_OPENAI_MODEL,
      clearActiveModelProfile,
      deleteModelProfile,
      normalizeApiKey,
      normalizeBaseUrl,
      normalizeModelName,
      normalizeReasoningEffort,
      readOpenAIChatCompletionConfig,
      readModelConfig,
      readOpenAIClientConfig,
      saveModelProfile,
      setActiveModelProfile,
    } = modelModule;

    assert.equal(normalizeModelName('  provider-model.v1  '), 'provider-model.v1');
    assert.equal(normalizeModelName('中文模型'), null);
    assert.equal(normalizeModelName('model with space'), null);
    assert.equal(normalizeApiKey(' sk-test '), 'sk-test');
    assert.equal(normalizeApiKey('sk test'), null);
    assert.equal(normalizeBaseUrl('https://example.com/v1/'), 'https://example.com/v1');
    assert.equal(normalizeBaseUrl('ftp://example.com'), null);
    assert.equal(normalizeReasoningEffort(' XHIGH '), 'xhigh');
    assert.equal(normalizeReasoningEffort('default'), null);
    assert.deepEqual(readOpenAIClientConfig(), {
      apiKey: null,
      baseURL: undefined,
      model: DEFAULT_OPENAI_MODEL,
      reasoningEffort: null,
      source: 'default',
    });
    assert.deepEqual(readOpenAIChatCompletionConfig(), {
      model: DEFAULT_OPENAI_MODEL,
    });

    process.env.OPENAI_API_KEY = 'env-key';
    process.env.OPENAI_BASE_URL = 'https://env.example/v1';
    process.env.OPENAI_MODEL = 'env-model';
    process.env.OPENAI_REASONING_EFFORT = 'high';
    assert.deepEqual(readOpenAIClientConfig(), {
      apiKey: 'env-key',
      baseURL: 'https://env.example/v1',
      model: 'env-model',
      reasoningEffort: 'high',
      source: 'environment',
    });
    assert.deepEqual(readOpenAIChatCompletionConfig(), {
      model: 'env-model',
      reasoning_effort: 'high',
    });

    const firstConfig = saveModelProfile({
      apiKey: 'profile-key-1',
      baseUrl: 'https://profile-one.example/v1',
      model: 'profile-model-1',
      name: '主配置',
      reasoningEffort: 'xhigh',
    });
    const firstProfileId = firstConfig.activeProfileId;
    assert.equal(firstConfig.source, 'profile');
    assert.equal(firstConfig.model, 'profile-model-1');
    assert.equal(firstConfig.apiKeyMasked, '••••ey-1');
    assert.equal(firstConfig.baseUrl, 'https://profile-one.example/v1');
    assert.equal(firstConfig.reasoningEffort, 'xhigh');
    assert.equal(firstConfig.profiles.length, 1);
    assert.equal(firstConfig.profiles[0].apiKeyMasked, '••••ey-1');
    assert.equal('apiKey' in firstConfig.profiles[0], false);

    const { getDatabase } = await import(createImportUrl('../src/lib/database.ts'));
    const storedProfiles = getDatabase()
      .prepare("SELECT value FROM app_meta WHERE key = 'openai_profiles_v1'")
      .get().value;
    assert.equal(storedProfiles.includes('profile-key-1'), false);
    assert.match(storedProfiles, /apiKeyCiphertext/);

    const secondConfig = saveModelProfile(
      {
        apiKey: 'profile-key-2',
        baseUrl: '',
        model: 'profile-model-2',
        name: '备用配置',
        reasoningEffort: '',
      },
      false,
    );
    assert.equal(secondConfig.activeProfileId, firstProfileId);
    assert.equal(secondConfig.profiles.length, 2);

    const secondProfileId = secondConfig.profiles.find(
      (profile) => profile.name === '备用配置',
    )?.id;
    assert.ok(secondProfileId);

    assert.equal(setActiveModelProfile(secondProfileId).model, 'profile-model-2');
    assert.deepEqual(readOpenAIClientConfig(), {
      apiKey: 'profile-key-2',
      baseURL: undefined,
      model: 'profile-model-2',
      reasoningEffort: null,
      source: 'profile',
    });
    assert.deepEqual(readOpenAIChatCompletionConfig(), {
      model: 'profile-model-2',
    });

    const envFallback = clearActiveModelProfile();
    assert.equal(envFallback.source, 'environment');
    assert.equal(envFallback.model, 'env-model');
    assert.equal(envFallback.reasoningEffort, 'high');

    const afterDelete = deleteModelProfile(secondProfileId);
    assert.equal(afterDelete.profiles.length, 1);
    assert.equal(readModelConfig().profiles[0].id, firstProfileId);
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    for (const [key, value] of Object.entries({
      OPENAI_API_KEY: previousEnv.apiKey,
      OPENAI_BASE_URL: previousEnv.baseUrl,
      MODEL_CONFIG_ENCRYPTION_KEY: previousEnv.encryptionKey,
      NODE_ENV: previousEnv.nodeEnv,
      OPENAI_MODEL: previousEnv.model,
      OPENAI_REASONING_EFFORT: previousEnv.reasoningEffort,
    })) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
