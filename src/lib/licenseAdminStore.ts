import { randomUUID } from 'node:crypto';
import { getDatabase } from './database';
import { generateLicenseCode, hashLicenseCode } from './licenseCode.ts';
import {
  mapLicenseCard,
  mapLicensePlan,
  mapUserEntitlement,
} from './licenseMappers.ts';
import {
  normalizeLicenseFeatures,
  serializeLicenseFeatures,
  type GeneratedLicenseCard,
  type LicenseAdminSummary,
} from './licenseTypes.ts';

function normalizeLimit(value: unknown) {
  const numberValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numberValue) || numberValue <= 0) {
    return null;
  }

  return Math.floor(numberValue);
}

function normalizePositiveInteger(value: unknown, fallback: number) {
  const numberValue = Number(value);
  if (!Number.isInteger(numberValue) || numberValue <= 0) {
    return fallback;
  }

  return numberValue;
}

function normalizeNote(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export async function listLicensePlans() {
  return getDatabase()
    .prepare('SELECT * FROM license_plans ORDER BY is_active DESC, created_at DESC')
    .all<Record<string, unknown>>()
    .map(mapLicensePlan);
}

export async function createLicensePlan(input: {
  dailyChatLimit?: unknown;
  durationDays?: unknown;
  features?: unknown;
  monthlyChatLimit?: unknown;
  name?: unknown;
}) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const durationDays = normalizePositiveInteger(input.durationDays, 0);
  const features = normalizeLicenseFeatures(input.features);

  if (!name) {
    throw new Error('套餐名称不能为空。');
  }

  if (!durationDays) {
    throw new Error('套餐有效天数必须大于 0。');
  }

  if (!Object.values(features).some(Boolean)) {
    throw new Error('套餐至少需要包含一个权益。');
  }

  const now = Date.now();
  const plan = {
    created_at: now,
    daily_chat_limit: normalizeLimit(input.dailyChatLimit),
    duration_days: durationDays,
    features_json: serializeLicenseFeatures(features),
    id: randomUUID(),
    is_active: 1,
    monthly_chat_limit: normalizeLimit(input.monthlyChatLimit),
    name,
    updated_at: now,
  };

  getDatabase()
    .prepare(`
      INSERT INTO license_plans (
        id, name, duration_days, features_json, daily_chat_limit,
        monthly_chat_limit, is_active, created_at, updated_at
      ) VALUES (
        :id, :name, :duration_days, :features_json, :daily_chat_limit,
        :monthly_chat_limit, :is_active, :created_at, :updated_at
      )
    `)
    .run(plan);

  return mapLicensePlan(plan);
}

export async function setLicensePlanActive(planId: string, isActive: boolean) {
  getDatabase()
    .prepare(`
      UPDATE license_plans
      SET is_active = :isActive, updated_at = :updatedAt
      WHERE id = :planId
    `)
    .run({
      isActive: isActive ? 1 : 0,
      planId,
      updatedAt: Date.now(),
    });
}

export async function listRecentLicenseCards(limit = 80) {
  return getDatabase()
    .prepare(`
      SELECT
        lc.*,
        lb.name AS batch_name,
        lp.name AS plan_name,
        u.display_name AS redeemed_by_display_name,
        u.username AS redeemed_by_username
      FROM license_cards lc
      JOIN license_plans lp ON lp.id = lc.plan_id
      LEFT JOIN license_batches lb ON lb.id = lc.batch_id
      LEFT JOIN users u ON u.id = lc.redeemed_by_user_id
      ORDER BY lc.created_at DESC
      LIMIT :limit
    `)
    .all<Record<string, unknown>>({ limit })
    .map(mapLicenseCard);
}

export async function listRecentUserEntitlements(limit = 80) {
  return getDatabase()
    .prepare(`
      SELECT
        ue.*,
        lp.name AS plan_name,
        u.display_name AS user_display_name,
        u.username AS username
      FROM user_entitlements ue
      JOIN license_plans lp ON lp.id = ue.plan_id
      JOIN users u ON u.id = ue.user_id
      ORDER BY ue.updated_at DESC
      LIMIT :limit
    `)
    .all<Record<string, unknown>>({ limit })
    .map(mapUserEntitlement);
}

export async function getLicenseAdminSummary(): Promise<LicenseAdminSummary> {
  const [plans, cards, entitlements] = await Promise.all([
    listLicensePlans(),
    listRecentLicenseCards(),
    listRecentUserEntitlements(),
  ]);

  return { cards, entitlements, plans };
}

export async function revokeLicenseCard(cardId: string) {
  const now = Date.now();
  getDatabase()
    .prepare(`
      UPDATE license_cards
      SET status = 'revoked', revoked_at = :now
      WHERE id = :cardId AND status != 'redeemed'
    `)
    .run({ cardId, now });
}

export async function generateLicenseCards(input: {
  batchName?: unknown;
  count?: unknown;
  createdBy?: string | null;
  maxRedemptions?: unknown;
  note?: unknown;
  planId?: unknown;
}): Promise<GeneratedLicenseCard[]> {
  const planId = typeof input.planId === 'string' ? input.planId : '';
  const count = normalizePositiveInteger(input.count, 1);
  const maxRedemptions = normalizePositiveInteger(input.maxRedemptions, 1);
  const note = normalizeNote(input.note);

  if (count > 500) {
    throw new Error('一次最多生成 500 张授权卡。');
  }

  const db = getDatabase();
  const planRow = db
    .prepare('SELECT * FROM license_plans WHERE id = :planId AND is_active = 1')
    .get<Record<string, unknown>>({ planId });
  if (!planRow) {
    throw new Error('请选择启用中的套餐。');
  }

  const plan = mapLicensePlan(planRow);
  const now = Date.now();
  const batchId = randomUUID();
  const batchName =
    typeof input.batchName === 'string' && input.batchName.trim()
      ? input.batchName.trim()
      : `${plan.name}授权卡-${new Date(now).toLocaleDateString('zh-CN')}`;
  const generated: GeneratedLicenseCard[] = [];

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      INSERT INTO license_batches (
        id, name, plan_id, card_count, created_by, created_at, note
      ) VALUES (
        :id, :name, :planId, :cardCount, :createdBy, :createdAt, :note
      )
    `).run({
      cardCount: count,
      createdAt: now,
      createdBy: input.createdBy ?? null,
      id: batchId,
      name: batchName,
      note,
      planId: plan.id,
    });

    const insertCard = db.prepare(`
      INSERT INTO license_cards (
        id, batch_id, plan_id, code_hash, code_suffix, status, max_redemptions,
        redeemed_count, valid_from, valid_until, redeemed_by_user_id, redeemed_at,
        created_at, revoked_at, note
      ) VALUES (
        :id, :batchId, :planId, :codeHash, :codeSuffix, 'unused', :maxRedemptions,
        0, NULL, NULL, NULL, NULL, :createdAt, NULL, :note
      )
    `);

    for (let index = 0; index < count; index += 1) {
      let attempts = 0;
      while (attempts < 8) {
        attempts += 1;
        const code = generateLicenseCode();
        const hashedCode = hashLicenseCode(code);
        const cardId = randomUUID();

        try {
          insertCard.run({
            batchId,
            codeHash: hashedCode.hash,
            codeSuffix: hashedCode.suffix,
            createdAt: now,
            id: cardId,
            maxRedemptions,
            note,
            planId: plan.id,
          });
          generated.push({
            batchId,
            batchName,
            code,
            codeSuffix: hashedCode.suffix,
            createdAt: now,
            id: cardId,
            maxRedemptions,
            note,
            planId: plan.id,
            planName: plan.name,
            redeemedAt: null,
            redeemedByDisplayName: null,
            redeemedByUserId: null,
            redeemedByUsername: null,
            redeemedCount: 0,
            revokedAt: null,
            status: 'unused',
            validFrom: null,
            validUntil: null,
          });
          break;
        } catch (error) {
          if (attempts >= 8) {
            throw error;
          }
        }
      }
    }

    db.exec('COMMIT');
    return generated;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
