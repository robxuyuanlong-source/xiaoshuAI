import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { AuthAuditEntry } from './authAudit';
import type { AuthStore } from './authTypes';
import { CHAT_SESSION_TABLES_SQL } from './databaseChatSessionSchema.js';
import { LICENSE_TABLES_SQL } from './databaseLicenseSchema.ts';

const DATABASE_PATH = process.env.LEARNING_SYSTEM_DATABASE_PATH
  ? path.resolve(process.env.LEARNING_SYSTEM_DATABASE_PATH)
  : path.join(process.cwd(), 'data', 'app.db');
const AUTH_STORE_PATH = path.join(process.cwd(), 'data', 'auth', 'store.json');
const AUDIT_LOG_PATH = path.join(process.cwd(), 'data', 'auth', 'audit-log.json');
const MEMORY_DIRECTORY = path.join(process.cwd(), 'data', 'learning-memory');

type MemorySeedEntry = {
  contentJson: string;
  ownerKey: string;
  updatedAt: number;
};

declare global {
  var __learningSystemDb__: DatabaseSync | undefined;
}

function readJsonFile<T>(filePath: string, fallback: T) {
  try {
    if (!existsSync(filePath)) {
      return fallback;
    }

    return JSON.parse(readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function readMemorySeeds() {
  if (!existsSync(MEMORY_DIRECTORY)) {
    return [] as MemorySeedEntry[];
  }

  return readdirSync(MEMORY_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .flatMap((entry) => {
      const ownerKey = entry.name.replace(/\.json$/i, '');
      if (!/^[a-z0-9_-]{8,80}$/.test(ownerKey)) {
        return [];
      }

      const fullPath = path.join(MEMORY_DIRECTORY, entry.name);
      const content = readJsonFile<Record<string, unknown> | null>(fullPath, null);
      if (!content) {
        return [];
      }

      return [
        {
          ownerKey,
          updatedAt:
            typeof content.updatedAt === 'number' ? content.updatedAt : Date.now(),
          contentJson: JSON.stringify(content),
        },
      ];
    });
}

function createTables(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL,
      can_access_studio INTEGER NOT NULL DEFAULT 1,
      default_portal TEXT NOT NULL DEFAULT 'studio',
      math_stage TEXT,
      grade_level TEXT,
      adult_confirmed_at INTEGER,
      foundation_level TEXT,
      learning_direction TEXT,
      goal_context TEXT,
      is_active INTEGER NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      last_login_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    ${CHAT_SESSION_TABLES_SQL}
    CREATE TABLE IF NOT EXISTS learning_memories (
      owner_key TEXT PRIMARY KEY,
      content_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS student_practice_progress (
      user_id TEXT NOT NULL,
      storage_key_suffix TEXT NOT NULL,
      content_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, storage_key_suffix),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_student_practice_progress_user_updated
    ON student_practice_progress(user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS student_review_item_states (
      user_id TEXT NOT NULL,
      item_key TEXT NOT NULL,
      status TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, item_key),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_student_review_item_states_user_updated
    ON student_review_item_states(user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS learning_plans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      goal TEXT NOT NULL,
      source_material_summary TEXT,
      status TEXT NOT NULL,
      current_stage_index INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_learning_plans_user_status
    ON learning_plans(user_id, status, updated_at DESC);
    CREATE TABLE IF NOT EXISTS learning_plan_stages (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      stage_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      objectives_json TEXT NOT NULL,
      prerequisites_json TEXT NOT NULL,
      study_actions_json TEXT NOT NULL,
      pass_criteria_json TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      status TEXT NOT NULL,
      passed_at INTEGER,
      FOREIGN KEY (plan_id) REFERENCES learning_plans(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_plan_stages_plan_stage
    ON learning_plan_stages(plan_id, stage_index);
    CREATE TABLE IF NOT EXISTS stage_assessments (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      stage_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      questions_json TEXT NOT NULL,
      answer_key_json TEXT NOT NULL,
      rubric_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (plan_id) REFERENCES learning_plans(id) ON DELETE CASCADE,
      FOREIGN KEY (stage_id) REFERENCES learning_plan_stages(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_stage_assessments_stage_created_at
    ON stage_assessments(stage_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS assessment_attempts (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      stage_id TEXT NOT NULL,
      assessment_id TEXT NOT NULL,
      user_answers_json TEXT NOT NULL,
      evaluation_json TEXT NOT NULL,
      result TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (plan_id) REFERENCES learning_plans(id) ON DELETE CASCADE,
      FOREIGN KEY (stage_id) REFERENCES learning_plan_stages(id) ON DELETE CASCADE,
      FOREIGN KEY (assessment_id) REFERENCES stage_assessments(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_assessment_attempts_stage_created_at
    ON assessment_attempts(stage_id, created_at DESC);
    ${LICENSE_TABLES_SQL}
    CREATE TABLE IF NOT EXISTS stage_progress_notes (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      stage_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      evidence_json TEXT NOT NULL,
      weak_points_json TEXT NOT NULL,
      recommended_next_actions_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (plan_id) REFERENCES learning_plans(id) ON DELETE CASCADE,
      FOREIGN KEY (stage_id) REFERENCES learning_plan_stages(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_stage_progress_notes_stage_created_at
    ON stage_progress_notes(stage_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS auth_audit_logs (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      actor_display_name TEXT,
      actor_role TEXT,
      actor_user_id TEXT,
      actor_username TEXT,
      created_at INTEGER NOT NULL,
      summary TEXT NOT NULL,
      target_display_name TEXT,
      target_user_id TEXT,
      target_username TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_auth_audit_logs_created_at
    ON auth_audit_logs(created_at DESC);
    CREATE TABLE IF NOT EXISTS learning_diagnostics (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      goal TEXT NOT NULL,
      foundation_level TEXT NOT NULL,
      learning_direction TEXT NOT NULL,
      answers_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_learning_diagnostics_user_created
    ON learning_diagnostics(user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS agent_workflow_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      workflow_id TEXT NOT NULL,
      workflow_type TEXT NOT NULL,
      step TEXT NOT NULL,
      tool_name TEXT NOT NULL,
      status TEXT NOT NULL,
      input_summary TEXT NOT NULL,
      result_summary TEXT,
      error_code TEXT,
      duration_ms INTEGER,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_agent_workflow_events_user_created
    ON agent_workflow_events(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_agent_workflow_events_workflow
    ON agent_workflow_events(workflow_id, created_at ASC);
    CREATE TABLE IF NOT EXISTS operation_idempotency (
      user_id TEXT NOT NULL,
      operation TEXT NOT NULL,
      idempotency_key TEXT NOT NULL,
      request_hash TEXT NOT NULL,
      response_json TEXT,
      status TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, operation, idempotency_key),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  try {
    db.exec('ALTER TABLE chat_messages ADD COLUMN structured_data_json TEXT;');
  } catch {
    // ignore when column already exists
  }

  try {
    db.exec("ALTER TABLE users ADD COLUMN default_portal TEXT NOT NULL DEFAULT 'studio';");
  } catch {
    // ignore when column already exists
  }

  try {
    db.exec('ALTER TABLE users ADD COLUMN can_access_studio INTEGER NOT NULL DEFAULT 1;');
  } catch {
    // ignore when column already exists
  }

  try {
    db.exec('ALTER TABLE users ADD COLUMN math_stage TEXT;');
  } catch {
    // ignore when column already exists
  }

  try {
    db.exec('ALTER TABLE users ADD COLUMN grade_level TEXT;');
  } catch {
    // ignore when column already exists
  }

  for (const migration of [
    'ALTER TABLE users ADD COLUMN adult_confirmed_at INTEGER;',
    'ALTER TABLE users ADD COLUMN foundation_level TEXT;',
    'ALTER TABLE users ADD COLUMN learning_direction TEXT;',
    'ALTER TABLE users ADD COLUMN goal_context TEXT;',
  ]) {
    try {
      db.exec(migration);
    } catch {
      // Incremental adult-profile columns may already exist after an upgrade.
    }
  }

  db.exec(`
    UPDATE users
    SET can_access_studio = 1
    WHERE can_access_studio IS NULL;
    UPDATE users
    SET default_portal = CASE role WHEN 'admin' THEN 'admin' ELSE 'studio' END
    WHERE default_portal IS NULL OR trim(default_portal) = '';
    UPDATE users
    SET default_portal = 'admin'
    WHERE role = 'admin';
    UPDATE users
    SET can_access_studio = 1
    WHERE role = 'admin';
  `);
}

function migrateLegacyFiles(db: DatabaseSync) {
  const migrated = db
    .prepare('SELECT value FROM app_meta WHERE key = :key')
    .get<{ value: string }>({ key: 'legacy_json_migrated_v1' });

  if (migrated?.value === '1') {
    return;
  }

  const authStore = readJsonFile<AuthStore>(AUTH_STORE_PATH, { users: [], sessions: [] });
  const auditEntries = readJsonFile<AuthAuditEntry[]>(AUDIT_LOG_PATH, []);
  const memorySeeds = readMemorySeeds();

  db.exec('BEGIN');

  try {
    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (
        id, username, display_name, role, is_active, password_hash, password_salt,
        created_at, updated_at, last_login_at
      ) VALUES (
        :id, :username, :displayName, :role, :isActive, :passwordHash, :passwordSalt,
        :createdAt, :updatedAt, :lastLoginAt
      )
    `);
    const insertSession = db.prepare(`
      INSERT OR IGNORE INTO sessions (
        id, user_id, created_at, expires_at, last_seen_at
      ) VALUES (
        :id, :userId, :createdAt, :expiresAt, :lastSeenAt
      )
    `);
    const insertMemory = db.prepare(`
      INSERT OR IGNORE INTO learning_memories (
        owner_key, content_json, updated_at
      ) VALUES (
        :ownerKey, :contentJson, :updatedAt
      )
    `);
    const insertAudit = db.prepare(`
      INSERT OR IGNORE INTO auth_audit_logs (
        id, action, actor_display_name, actor_role, actor_user_id, actor_username,
        created_at, summary, target_display_name, target_user_id, target_username
      ) VALUES (
        :id, :action, :actorDisplayName, :actorRole, :actorUserId, :actorUsername,
        :createdAt, :summary, :targetDisplayName, :targetUserId, :targetUsername
      )
    `);

    for (const user of authStore.users ?? []) {
      insertUser.run({
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        isActive: user.isActive ? 1 : 0,
        passwordHash: user.passwordHash,
        passwordSalt: user.passwordSalt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        lastLoginAt: user.lastLoginAt,
      });
    }

    for (const session of authStore.sessions ?? []) {
      insertSession.run({
        id: session.id,
        userId: session.userId,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        lastSeenAt: session.lastSeenAt,
      });
    }

    for (const memory of memorySeeds) {
      insertMemory.run(memory);
    }

    for (const entry of auditEntries) {
      insertAudit.run({
        id: entry.id,
        action: entry.action,
        actorDisplayName: entry.actorDisplayName,
        actorRole: entry.actorRole,
        actorUserId: entry.actorUserId,
        actorUsername: entry.actorUsername,
        createdAt: entry.createdAt,
        summary: entry.summary,
        targetDisplayName: entry.targetDisplayName,
        targetUserId: entry.targetUserId,
        targetUsername: entry.targetUsername,
      });
    }

    db.prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (:key, :value)').run({
      key: 'legacy_json_migrated_v1',
      value: '1',
    });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function initializeDatabase() {
  mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });
  const db = new DatabaseSync(DATABASE_PATH);
  createTables(db);
  migrateLegacyFiles(db);
  return db;
}

export function getDatabase() {
  if (!globalThis.__learningSystemDb__) {
    globalThis.__learningSystemDb__ = initializeDatabase();
  }

  return globalThis.__learningSystemDb__;
}
