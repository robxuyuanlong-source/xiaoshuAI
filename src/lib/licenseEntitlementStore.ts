import { randomUUID } from 'node:crypto';
import { getDatabase } from './database';
import { hashLicenseCode } from './licenseCode.ts';
import {
  mapLicensePlan,
  mapUserEntitlement,
} from './licenseMappers.ts';
import {
  formatLicenseFeatureLabels,
  serializeLicenseFeatures,
  type LicenseFeature,
  type LicensePlan,
  type UserEntitlement,
} from './licenseTypes.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

function expireStaleEntitlements(now: number) {
  getDatabase()
    .prepare(`
      UPDATE user_entitlements
      SET status = 'expired', updated_at = :now
      WHERE status = 'active' AND expires_at <= :now
    `)
    .run({ now });
}

function getActiveEntitlementRow(userId: string, now: number) {
  return getDatabase()
    .prepare(`
      SELECT ue.*, lp.name AS plan_name, u.display_name AS user_display_name,
             u.username AS username
      FROM user_entitlements ue
      JOIN license_plans lp ON lp.id = ue.plan_id
      JOIN users u ON u.id = ue.user_id
      WHERE ue.user_id = :userId
        AND ue.status = 'active'
        AND ue.starts_at <= :now
        AND ue.expires_at > :now
      ORDER BY ue.expires_at DESC
      LIMIT 1
    `)
    .get<Record<string, unknown>>({ now, userId });
}

export async function readUserEntitlement(userId: string, now = Date.now()) {
  expireStaleEntitlements(now);
  const row = getActiveEntitlementRow(userId, now);
  return row ? mapUserEntitlement(row) : null;
}

export async function hasActiveFeature(
  userId: string,
  feature: LicenseFeature,
  now = Date.now(),
) {
  const entitlement = await readUserEntitlement(userId, now);
  return !!entitlement?.features[feature];
}

export async function redeemLicenseCode(userId: string, rawCode: unknown) {
  const { hash } = hashLicenseCode(rawCode);
  const db = getDatabase();
  const now = Date.now();
  let entitlement: UserEntitlement | null = null;
  let plan: LicensePlan | null = null;

  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db
      .prepare(`
        SELECT lc.*, lp.name AS plan_name, lp.duration_days, lp.features_json,
               lp.daily_chat_limit, lp.monthly_chat_limit, lp.is_active,
               lp.created_at AS plan_created_at, lp.updated_at AS plan_updated_at
        FROM license_cards lc
        JOIN license_plans lp ON lp.id = lc.plan_id
        WHERE lc.code_hash = :hash
        LIMIT 1
      `)
      .get<Record<string, unknown>>({ hash });

    if (!row || Number(row.is_active) !== 1) {
      throw new Error('授权码无效或不可用。');
    }

    if (row.status === 'revoked' || row.status === 'redeemed') {
      throw new Error('授权码无效或不可用。');
    }

    if (row.valid_from !== null && Number(row.valid_from) > now) {
      throw new Error('授权码无效或不可用。');
    }

    if (row.valid_until !== null && Number(row.valid_until) <= now) {
      db.prepare("UPDATE license_cards SET status = 'expired' WHERE id = :id").run({
        id: row.id,
      });
      throw new Error('授权码无效或不可用。');
    }

    if (Number(row.redeemed_count) >= Number(row.max_redemptions)) {
      throw new Error('授权码无效或不可用。');
    }

    plan = mapLicensePlan({
      created_at: row.plan_created_at,
      daily_chat_limit: row.daily_chat_limit,
      duration_days: row.duration_days,
      features_json: row.features_json,
      id: row.plan_id,
      is_active: row.is_active,
      monthly_chat_limit: row.monthly_chat_limit,
      name: row.plan_name,
      updated_at: row.plan_updated_at,
    });

    const featuresJson = serializeLicenseFeatures(plan.features);
    const existing = db
      .prepare(`
        SELECT *
        FROM user_entitlements
        WHERE user_id = :userId AND plan_id = :planId
          AND status = 'active' AND expires_at > :now
        ORDER BY expires_at DESC
        LIMIT 1
      `)
      .get<Record<string, unknown>>({ now, planId: plan.id, userId });
    const baseExpiresAt = existing ? Number(existing.expires_at) : now;
    const expiresAt = baseExpiresAt + plan.durationDays * DAY_MS;

    if (existing) {
      db.prepare(`
        UPDATE user_entitlements
        SET source_card_id = :cardId, features_json = :featuresJson,
            expires_at = :expiresAt, updated_at = :now
        WHERE id = :id
      `).run({
        cardId: row.id,
        expiresAt,
        featuresJson,
        id: existing.id,
        now,
      });
    } else {
      db.prepare(`
        INSERT INTO user_entitlements (
          id, user_id, plan_id, source_card_id, status, features_json,
          starts_at, expires_at, created_at, updated_at
        ) VALUES (
          :id, :userId, :planId, :cardId, 'active', :featuresJson,
          :startsAt, :expiresAt, :createdAt, :updatedAt
        )
      `).run({
        cardId: row.id,
        createdAt: now,
        expiresAt,
        featuresJson,
        id: randomUUID(),
        planId: plan.id,
        startsAt: now,
        updatedAt: now,
        userId,
      });
    }

    const nextRedeemedCount = Number(row.redeemed_count) + 1;
    db.prepare(`
      UPDATE license_cards
      SET redeemed_count = :redeemedCount,
          status = :status,
          redeemed_by_user_id = :userId,
          redeemed_at = :now
      WHERE id = :id
    `).run({
      id: row.id,
      now,
      redeemedCount: nextRedeemedCount,
      status:
        nextRedeemedCount >= Number(row.max_redemptions) ? 'redeemed' : 'unused',
      userId,
    });

    if (plan.features.studio) {
      db.prepare('UPDATE users SET can_access_studio = 1 WHERE id = :userId').run({
        userId,
      });
    }

    db.exec('COMMIT');
    entitlement = await readUserEntitlement(userId, now);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  if (!entitlement || !plan) {
    throw new Error('授权开通失败，请稍后再试。');
  }

  return {
    entitlement,
    message: `开通成功：${plan.name}，有效期至 ${new Date(entitlement.expiresAt).toLocaleDateString('zh-CN')}，已开通功能：${formatLicenseFeatureLabels(entitlement.features)}。`,
    plan,
  };
}
