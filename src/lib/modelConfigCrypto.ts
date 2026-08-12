import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const CIPHER_ALGORITHM = 'aes-256-gcm';
const LOCAL_KEY_PATH = path.resolve('.runtime/model-config.key');
const PAYLOAD_VERSION = 'v1';

function decodeConfiguredKey(configuredKey: string) {
  if (!configuredKey.startsWith('base64:')) {
    return createHash('sha256').update(configuredKey, 'utf8').digest();
  }

  const decodedKey = Buffer.from(configuredKey.slice('base64:'.length), 'base64');
  if (decodedKey.length !== 32) {
    throw new Error('MODEL_CONFIG_ENCRYPTION_KEY 的 base64 密钥必须解码为 32 字节。');
  }
  return decodedKey;
}

function resolveEncryptionKey() {
  const configuredKey = process.env.MODEL_CONFIG_ENCRYPTION_KEY?.trim();
  if (configuredKey) {
    return decodeConfiguredKey(configuredKey);
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('生产环境必须配置 MODEL_CONFIG_ENCRYPTION_KEY。');
  }

  // 本地开发使用仓库外提交范围的随机密钥；生产迁移时可用 base64: 前缀复用它。
  try {
    return Buffer.from(readFileSync(LOCAL_KEY_PATH, 'utf8').trim(), 'base64');
  } catch {
    const key = randomBytes(32);
    mkdirSync(path.dirname(LOCAL_KEY_PATH), { recursive: true });
    writeFileSync(LOCAL_KEY_PATH, key.toString('base64'), { encoding: 'utf8', mode: 0o600 });
    return key;
  }
}

/** 使用带认证的 AES-GCM 加密模型凭据，返回可版本化的单字段载荷。 */
export function encryptModelSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER_ALGORITHM, resolveEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [PAYLOAD_VERSION, iv.toString('base64'), tag.toString('base64'), ciphertext.toString('base64')].join('.');
}

/** 解密并验证模型凭据；认证失败时拒绝静默回退，避免使用损坏或被篡改的配置。 */
export function decryptModelSecret(payload: string) {
  const [version, ivValue, tagValue, ciphertextValue] = payload.split('.');
  if (version !== PAYLOAD_VERSION || !ivValue || !tagValue || !ciphertextValue) {
    throw new Error('模型凭据密文格式无效。');
  }

  const decipher = createDecipheriv(
    CIPHER_ALGORITHM,
    resolveEncryptionKey(),
    Buffer.from(ivValue, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(tagValue, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextValue, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
