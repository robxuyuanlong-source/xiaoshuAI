import { randomUUID } from 'node:crypto';
import {
  createPasswordRecord,
  normalizeDisplayName,
  normalizeUsername,
  validatePassword,
  verifyPassword,
} from './authCrypto.ts';
import { getDatabase } from './database';
import type {
  AppPortal,
  AppSession,
  AppUser,
  AppUserRole,
  GradeLevel,
  MathLearningStage,
  StoredAppUser,
} from './authTypes';
import { isGradeLevelCompatible } from './userPreferences.ts';
import {
  normalizeFoundationLevel,
  normalizeGoalContext,
  normalizeLearningDirection,
} from './learningProfile.ts';

const SESSION_MAX_AGE = 60 * 60 * 24 * 30 * 1000;

function normalizeDefaultPortal(
  value: unknown,
  role: AppUserRole,
  fallbackForLearner: AppPortal,
): AppPortal {
  if (role === 'admin') {
    return value === 'student' || value === 'studio' || value === 'admin'
      ? value
      : 'admin';
  }

  return value === 'student' || value === 'studio' ? value : fallbackForLearner;
}

function normalizeCanAccessStudio(value: unknown, role: AppUserRole) {
  if (role === 'admin') {
    return true;
  }

  return value === true || value === 1 || value === '1';
}

function normalizeMathStage(value: unknown): MathLearningStage {
  return value === 'primary' || value === 'middle' || value === 'high' ? value : null;
}

function normalizeGradeLevel(value: unknown): GradeLevel {
  return typeof value === 'string' && /^grade_(?:[1-9]|1[0-2])$/.test(value)
    ? (value as GradeLevel)
    : null;
}

function getInitialDefaultPortal(role: AppUserRole): AppPortal {
  return role === 'admin' ? 'admin' : 'student';
}

function mapStoredUser(row: Record<string, unknown>): StoredAppUser {
  const role = row.role === 'admin' ? 'admin' : 'learner';
  const canAccessStudio = normalizeCanAccessStudio(row.can_access_studio, role);
  const fallbackPortal = role === 'admin' ? 'admin' : canAccessStudio ? 'studio' : 'student';
  const mathStage = normalizeMathStage(row.math_stage);
  const gradeLevel = normalizeGradeLevel(row.grade_level);
  const defaultPortal = normalizeDefaultPortal(row.default_portal, role, fallbackPortal);

  return {
    id: String(row.id),
    username: String(row.username),
    displayName: String(row.display_name),
    canAccessStudio,
    defaultPortal:
      canAccessStudio || defaultPortal !== 'studio'
        ? defaultPortal
        : 'student',
    mathStage,
    gradeLevel: isGradeLevelCompatible(mathStage, gradeLevel) ? gradeLevel : null,
    adultConfirmedAt:
      row.adult_confirmed_at === null || row.adult_confirmed_at === undefined
        ? null
        : Number(row.adult_confirmed_at),
    foundationLevel: normalizeFoundationLevel(row.foundation_level),
    learningDirection: normalizeLearningDirection(row.learning_direction),
    goalContext: normalizeGoalContext(row.goal_context),
    role,
    isActive: Number(row.is_active) === 1,
    passwordHash: String(row.password_hash),
    passwordSalt: String(row.password_salt),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    lastLoginAt:
      row.last_login_at === null || row.last_login_at === undefined
        ? null
        : Number(row.last_login_at),
  };
}

function sanitizeUser(user: StoredAppUser): AppUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    canAccessStudio: user.canAccessStudio,
    defaultPortal: user.defaultPortal,
    mathStage: user.mathStage,
    gradeLevel: user.gradeLevel,
    adultConfirmedAt: user.adultConfirmedAt,
    foundationLevel: user.foundationLevel,
    learningDirection: user.learningDirection,
    goalContext: user.goalContext,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function cleanupExpiredSessions() {
  getDatabase()
    .prepare('DELETE FROM sessions WHERE expires_at <= :now')
    .run({ now: Date.now() });
}

function listStoredUsers() {
  return getDatabase()
    .prepare('SELECT * FROM users ORDER BY created_at DESC')
    .all<Record<string, unknown>>()
    .map(mapStoredUser);
}

function countActiveAdmins(users: StoredAppUser[]) {
  return users.filter((user) => user.role === 'admin' && user.isActive).length;
}

function assertCanRemoveAdmin(users: StoredAppUser[], targetUser: StoredAppUser) {
  if (targetUser.role !== 'admin' || !targetUser.isActive) {
    return;
  }

  if (countActiveAdmins(users) <= 1) {
    throw new Error('系统至少需要保留一个启用中的管理员。');
  }
}

export async function hasAnyAdminUser() {
  const row = getDatabase()
    .prepare('SELECT 1 AS value FROM users WHERE role = :role LIMIT 1')
    .get<{ value: number }>({ role: 'admin' });

  return !!row?.value;
}

export async function listUsers() {
  return listStoredUsers().map(sanitizeUser);
}

export async function getUserById(userId: string) {
  const row = getDatabase()
    .prepare('SELECT * FROM users WHERE id = :id')
    .get<Record<string, unknown>>({ id: userId });

  return row ? sanitizeUser(mapStoredUser(row)) : null;
}

export async function createUser(input: {
  adultConfirmed?: unknown;
  canAccessStudio?: unknown;
  username: unknown;
  displayName: unknown;
  password: unknown;
  role: AppUserRole;
}) {
  const username = normalizeUsername(input.username);
  const displayName = normalizeDisplayName(input.displayName);
  const password = validatePassword(input.password);
  const canAccessStudio = normalizeCanAccessStudio(input.canAccessStudio, input.role);

  if (!username || !displayName || !password) {
    throw new Error('用户信息不合法，请检查用户名、显示名和密码。');
  }

  const existingUser = getDatabase()
    .prepare('SELECT 1 AS value FROM users WHERE username = :username')
    .get<{ value: number }>({ username });

  if (existingUser?.value) {
    throw new Error('用户名已存在。');
  }

  const now = Date.now();
  const nextUser: StoredAppUser = {
    id: randomUUID(),
    username,
    displayName,
    canAccessStudio,
    defaultPortal: getInitialDefaultPortal(input.role),
    mathStage: null,
    gradeLevel: null,
    adultConfirmedAt: input.adultConfirmed === true ? now : null,
    foundationLevel: null,
    learningDirection: null,
    goalContext: null,
    role: input.role,
    isActive: true,
    ...createPasswordRecord(password),
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };

  getDatabase()
    .prepare(`
      INSERT INTO users (
        id, username, display_name, role, can_access_studio, default_portal, math_stage, grade_level,
        adult_confirmed_at, foundation_level, learning_direction, goal_context,
        is_active, password_hash, password_salt, created_at, updated_at, last_login_at
      ) VALUES (
        :id, :username, :displayName, :role, :canAccessStudio, :defaultPortal, :mathStage, :gradeLevel,
        :adultConfirmedAt, :foundationLevel, :learningDirection, :goalContext,
        :isActive, :passwordHash, :passwordSalt, :createdAt, :updatedAt, :lastLoginAt
      )
    `)
    .run({
      ...nextUser,
      canAccessStudio: nextUser.canAccessStudio ? 1 : 0,
      isActive: nextUser.isActive ? 1 : 0,
    });

  return sanitizeUser(nextUser);
}

export async function updateUser(
  userId: string,
  changes: {
    canAccessStudio?: unknown;
    displayName?: unknown;
    defaultPortal?: unknown;
    gradeLevel?: unknown;
    isActive?: unknown;
    mathStage?: unknown;
    password?: unknown;
    role?: unknown;
    adultConfirmed?: unknown;
    foundationLevel?: unknown;
    learningDirection?: unknown;
    goalContext?: unknown;
  },
) {
  const users = listStoredUsers();
  const targetUser = users.find((user) => user.id === userId);

  if (!targetUser) {
    throw new Error('用户不存在。');
  }

  const nextRole =
    changes.role === 'admin' || changes.role === 'learner'
      ? changes.role
      : targetUser.role;
  const nextCanAccessStudio =
    changes.canAccessStudio === undefined
      ? normalizeCanAccessStudio(targetUser.canAccessStudio, nextRole)
      : normalizeCanAccessStudio(changes.canAccessStudio, nextRole);
  const nextIsActive =
    typeof changes.isActive === 'boolean' ? changes.isActive : targetUser.isActive;
  const nextDisplayName =
    changes.displayName === undefined
      ? targetUser.displayName
      : normalizeDisplayName(changes.displayName);
  const nextMathStage =
    changes.mathStage === undefined
      ? targetUser.mathStage
      : normalizeMathStage(changes.mathStage);
  const nextGradeLevel =
    changes.gradeLevel === undefined
      ? targetUser.gradeLevel
      : normalizeGradeLevel(changes.gradeLevel);
  const nextPassword =
    changes.password === undefined ? null : validatePassword(changes.password);
  const nextDefaultPortal =
    changes.defaultPortal === undefined
      ? normalizeDefaultPortal(
          targetUser.defaultPortal,
          nextRole,
          nextCanAccessStudio ? 'studio' : getInitialDefaultPortal(nextRole),
        )
      : normalizeDefaultPortal(
          changes.defaultPortal,
          nextRole,
          nextCanAccessStudio ? 'studio' : getInitialDefaultPortal(nextRole),
        );
  const normalizedDefaultPortal =
    nextCanAccessStudio || nextDefaultPortal !== 'studio'
      ? nextDefaultPortal
      : 'student';
  const nextFoundationLevel =
    changes.foundationLevel === undefined
      ? targetUser.foundationLevel
      : normalizeFoundationLevel(changes.foundationLevel);
  const nextLearningDirection =
    changes.learningDirection === undefined
      ? targetUser.learningDirection
      : normalizeLearningDirection(changes.learningDirection);
  const nextGoalContext =
    changes.goalContext === undefined
      ? targetUser.goalContext
      : normalizeGoalContext(changes.goalContext);
  const nextAdultConfirmedAt =
    targetUser.adultConfirmedAt ?? (changes.adultConfirmed === true ? Date.now() : null);
  const normalizedGradeLevel = isGradeLevelCompatible(nextMathStage, nextGradeLevel)
    ? nextGradeLevel
    : null;

  if (!nextDisplayName) {
    throw new Error('显示名不合法。');
  }

  if (
    targetUser.role === 'admin' &&
    targetUser.isActive &&
    (nextRole !== 'admin' || nextIsActive !== true)
  ) {
    assertCanRemoveAdmin(users, targetUser);
  }

  const passwordRecord = nextPassword
    ? createPasswordRecord(nextPassword)
    : {
        passwordHash: targetUser.passwordHash,
        passwordSalt: targetUser.passwordSalt,
      };
  const updatedUser: StoredAppUser = {
    ...targetUser,
    displayName: nextDisplayName,
    canAccessStudio: nextCanAccessStudio,
    defaultPortal: normalizedDefaultPortal,
    mathStage: nextMathStage,
    gradeLevel: normalizedGradeLevel,
    adultConfirmedAt: nextAdultConfirmedAt,
    foundationLevel: nextFoundationLevel,
    learningDirection: nextLearningDirection,
    goalContext: nextGoalContext,
    isActive: nextIsActive,
    role: nextRole,
    ...passwordRecord,
    updatedAt: Date.now(),
  };

  const db = getDatabase();
  db.prepare(`
    UPDATE users
    SET display_name = :displayName,
        role = :role,
        can_access_studio = :canAccessStudio,
        default_portal = :defaultPortal,
        math_stage = :mathStage,
        grade_level = :gradeLevel,
        adult_confirmed_at = :adultConfirmedAt,
        foundation_level = :foundationLevel,
        learning_direction = :learningDirection,
        goal_context = :goalContext,
        is_active = :isActive,
        password_hash = :passwordHash,
        password_salt = :passwordSalt,
        updated_at = :updatedAt
    WHERE id = :id
  `).run({
    id: updatedUser.id,
    displayName: updatedUser.displayName,
    role: updatedUser.role,
    canAccessStudio: updatedUser.canAccessStudio ? 1 : 0,
    defaultPortal: updatedUser.defaultPortal,
    mathStage: updatedUser.mathStage,
    gradeLevel: updatedUser.gradeLevel,
    adultConfirmedAt: updatedUser.adultConfirmedAt,
    foundationLevel: updatedUser.foundationLevel,
    learningDirection: updatedUser.learningDirection,
    goalContext: updatedUser.goalContext,
    isActive: updatedUser.isActive ? 1 : 0,
    passwordHash: updatedUser.passwordHash,
    passwordSalt: updatedUser.passwordSalt,
    updatedAt: updatedUser.updatedAt,
  });

  if (!nextIsActive) {
    db.prepare('DELETE FROM sessions WHERE user_id = :userId').run({ userId });
  }

  return sanitizeUser(updatedUser);
}

export async function deleteUser(userId: string) {
  const users = listStoredUsers();
  const targetUser = users.find((user) => user.id === userId);

  if (!targetUser) {
    throw new Error('用户不存在。');
  }

  assertCanRemoveAdmin(users, targetUser);
  const db = getDatabase();
  db.exec('BEGIN');
  try {
    // 学习记忆使用逻辑 owner key，不受 users 外键级联影响，需要显式清除。
    db.prepare('DELETE FROM learning_memories WHERE owner_key = :ownerKey')
      .run({ ownerKey: `user-${userId}` });
    db.prepare('DELETE FROM auth_audit_logs WHERE actor_user_id = :userId OR target_user_id = :userId')
      .run({ userId });
    db.prepare('DELETE FROM users WHERE id = :id').run({ id: userId });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export async function authenticateUser(usernameInput: unknown, passwordInput: unknown) {
  const username = normalizeUsername(usernameInput);
  const password = validatePassword(passwordInput);

  if (!username || !password) {
    throw new Error('用户名或密码格式不正确。');
  }

  const row = getDatabase()
    .prepare('SELECT * FROM users WHERE username = :username')
    .get<Record<string, unknown>>({ username });
  const user = row ? mapStoredUser(row) : null;

  if (!user || !user.isActive) {
    throw new Error('用户名或密码错误。');
  }

  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    throw new Error('用户名或密码错误。');
  }

  const updatedUser: StoredAppUser = {
    ...user,
    lastLoginAt: Date.now(),
    updatedAt: Date.now(),
  };

  getDatabase()
    .prepare('UPDATE users SET last_login_at = :lastLoginAt, updated_at = :updatedAt WHERE id = :id')
    .run({
      id: updatedUser.id,
      lastLoginAt: updatedUser.lastLoginAt,
      updatedAt: updatedUser.updatedAt,
    });

  return sanitizeUser(updatedUser);
}

export async function createSessionForUser(userId: string) {
  const row = getDatabase()
    .prepare('SELECT * FROM users WHERE id = :id')
    .get<Record<string, unknown>>({ id: userId });
  const user = row ? mapStoredUser(row) : null;

  if (!user || !user.isActive) {
    throw new Error('用户不存在或已被禁用。');
  }

  cleanupExpiredSessions();

  const now = Date.now();
  const nextSession: AppSession = {
    id: randomUUID(),
    userId,
    createdAt: now,
    expiresAt: now + SESSION_MAX_AGE,
    lastSeenAt: now,
  };

  const db = getDatabase();
  db.prepare('DELETE FROM sessions WHERE user_id = :userId').run({ userId });
  db.prepare(`
    INSERT INTO sessions (id, user_id, created_at, expires_at, last_seen_at)
    VALUES (:id, :userId, :createdAt, :expiresAt, :lastSeenAt)
  `).run(nextSession);

  return nextSession;
}

export async function deleteSession(sessionId: string | null | undefined) {
  if (!sessionId) {
    return;
  }

  getDatabase().prepare('DELETE FROM sessions WHERE id = :id').run({ id: sessionId });
}

export async function getUserBySessionId(sessionId: string | null | undefined) {
  if (!sessionId) {
    return null;
  }

  // Keep session reads side-effect free so concurrent page renders do not lock SQLite.
  const row = getDatabase()
    .prepare(`
      SELECT u.*
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.id = :sessionId AND s.expires_at > :now AND u.is_active = 1
    `)
    .get<Record<string, unknown>>({
      sessionId,
      now: Date.now(),
    });

  return row ? sanitizeUser(mapStoredUser(row)) : null;
}
