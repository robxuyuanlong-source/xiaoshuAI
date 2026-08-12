import { getDatabase } from './database';
import type { AppUser, AppUserRole } from './authTypes';

export type AuthAuditAction =
  | 'setup_admin'
  | 'register'
  | 'login'
  | 'logout'
  | 'create_user'
  | 'update_user'
  | 'delete_user'
  | 'profile_update'
  | 'create_license_plan'
  | 'delete_license_plan'
  | 'generate_license_cards'
  | 'redeem_license'
  | 'revoke_license_card'
  | 'update_license_plan';

export interface AuthAuditEntry {
  id: string;
  action: AuthAuditAction;
  actorDisplayName: string | null;
  actorRole: AppUserRole | null;
  actorUserId: string | null;
  actorUsername: string | null;
  createdAt: number;
  summary: string;
  targetDisplayName: string | null;
  targetUserId: string | null;
  targetUsername: string | null;
}

function getUserAuditFields(user: AppUser | null | undefined) {
  if (!user) {
    return {
      displayName: null,
      role: null,
      userId: null,
      username: null,
    };
  }

  return {
    displayName: user.displayName,
    role: user.role,
    userId: user.id,
    username: user.username,
  };
}

function mapAuditEntry(row: Record<string, unknown>): AuthAuditEntry {
  return {
    id: String(row.id),
    action: row.action as AuthAuditAction,
    actorDisplayName:
      row.actor_display_name === null ? null : String(row.actor_display_name),
    actorRole:
      row.actor_role === 'admin' || row.actor_role === 'learner'
        ? row.actor_role
        : null,
    actorUserId: row.actor_user_id === null ? null : String(row.actor_user_id),
    actorUsername: row.actor_username === null ? null : String(row.actor_username),
    createdAt: Number(row.created_at),
    summary: String(row.summary),
    targetDisplayName:
      row.target_display_name === null ? null : String(row.target_display_name),
    targetUserId: row.target_user_id === null ? null : String(row.target_user_id),
    targetUsername:
      row.target_username === null ? null : String(row.target_username),
  };
}

export async function appendAuthAuditEntry(input: {
  action: AuthAuditAction;
  actor?: AppUser | null;
  summary: string;
  target?: AppUser | null;
}) {
  const actor = getUserAuditFields(input.actor);
  const target = getUserAuditFields(input.target);
  const nextEntry: AuthAuditEntry = {
    id: crypto.randomUUID(),
    action: input.action,
    actorDisplayName: actor.displayName,
    actorRole: actor.role,
    actorUserId: actor.userId,
    actorUsername: actor.username,
    createdAt: Date.now(),
    summary: input.summary,
    targetDisplayName: target.displayName,
    targetUserId: target.userId,
    targetUsername: target.username,
  };

  getDatabase()
    .prepare(`
      INSERT INTO auth_audit_logs (
        id, action, actor_display_name, actor_role, actor_user_id, actor_username,
        created_at, summary, target_display_name, target_user_id, target_username
      ) VALUES (
        :id, :action, :actorDisplayName, :actorRole, :actorUserId, :actorUsername,
        :createdAt, :summary, :targetDisplayName, :targetUserId, :targetUsername
      )
    `)
    .run(nextEntry);

  return nextEntry;
}

export async function listRecentAuthAuditEntries(limit = 30) {
  return getDatabase()
    .prepare(`
      SELECT *
      FROM auth_audit_logs
      ORDER BY created_at DESC
      LIMIT :limit
    `)
    .all<Record<string, unknown>>({ limit })
    .map(mapAuditEntry);
}
