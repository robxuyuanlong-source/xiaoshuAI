import { randomUUID } from 'node:crypto';
import type { AppUser } from './authTypes';
import { getDatabase } from './database';
import { mapLicensePlan } from './licenseMappers.ts';
import { readUserEntitlement } from './licenseEntitlementStore.ts';
import {
  FREE_FEATURE_LIMITS,
  type LicenseFeature,
  type LicensePlan,
} from './licenseTypes.ts';

export class LicenseAccessError extends Error {
  code = 'PAYMENT_REQUIRED';
  feature: LicenseFeature;
  status = 402;

  constructor(feature: LicenseFeature, message: string) {
    super(message);
    this.name = 'LicenseAccessError';
    this.feature = feature;
  }
}

function startOfLocalDay(timestamp: number) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function startOfLocalMonth(timestamp: number) {
  const date = new Date(timestamp);
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function countUsage(userId: string, feature: LicenseFeature, since: number) {
  const row = getDatabase()
    .prepare(`
      SELECT COALESCE(SUM(amount), 0) AS total
      FROM usage_events
      WHERE user_id = :userId AND feature = :feature AND created_at >= :since
    `)
    .get<{ total: number }>({ feature, since, userId });

  return Number(row?.total ?? 0);
}

function recordUsage(input: {
  feature: LicenseFeature;
  metadata?: Record<string, unknown>;
  model?: string | null;
  now: number;
  userId: string;
}) {
  getDatabase()
    .prepare(`
      INSERT INTO usage_events (
        id, user_id, feature, amount, model, created_at, metadata_json
      ) VALUES (
        :id, :userId, :feature, 1, :model, :createdAt, :metadataJson
      )
    `)
    .run({
      createdAt: input.now,
      feature: input.feature,
      id: randomUUID(),
      metadataJson: input.metadata ? JSON.stringify(input.metadata) : null,
      model: input.model ?? null,
      userId: input.userId,
    });
}

function readPlan(planId: string) {
  const row = getDatabase()
    .prepare('SELECT * FROM license_plans WHERE id = :planId')
    .get<Record<string, unknown>>({ planId });

  return row ? mapLicensePlan(row) : null;
}

function assertPaidUsageLimit(
  userId: string,
  feature: LicenseFeature,
  plan: LicensePlan,
  now: number,
) {
  if (feature !== 'chat') {
    return;
  }

  if (plan.dailyChatLimit !== null) {
    const usedToday = countUsage(userId, feature, startOfLocalDay(now));
    if (usedToday >= plan.dailyChatLimit) {
      throw new LicenseAccessError(
        feature,
        '今日套餐 AI 答疑次数已用完，请明天再试或联系管理员升级套餐。',
      );
    }
  }

  if (plan.monthlyChatLimit !== null) {
    const usedThisMonth = countUsage(userId, feature, startOfLocalMonth(now));
    if (usedThisMonth >= plan.monthlyChatLimit) {
      throw new LicenseAccessError(
        feature,
        '本月套餐 AI 答疑次数已用完，请下月再试或联系管理员升级套餐。',
      );
    }
  }
}

function assertFreeUsageLimit(
  userId: string,
  feature: LicenseFeature,
  now: number,
) {
  const freeLimit = FREE_FEATURE_LIMITS[feature];
  if (freeLimit.limit <= 0) {
    throw new LicenseAccessError(
      feature,
      '该功能需要会员权益，请先输入授权码开通。',
    );
  }

  const since = freeLimit.period === 'day' ? startOfLocalDay(now) : 0;
  const used = countUsage(userId, feature, since);
  if (used >= freeLimit.limit) {
    throw new LicenseAccessError(
      feature,
      feature === 'chat'
        ? '今日免费 AI 答疑次数已用完，输入授权码后可继续使用。'
        : '免费体验次数已用完，输入授权码后可继续使用。',
    );
  }
}

export async function consumeFeatureAccess(input: {
  feature: LicenseFeature;
  metadata?: Record<string, unknown>;
  model?: string | null;
  now?: number;
  user: Pick<AppUser, 'id' | 'role'>;
}) {
  const now = input.now ?? Date.now();

  if (process.env.DEMO_MODE === 'true') {
    return { entitlement: null, tier: 'demo' as const };
  }

  if (input.user.role === 'admin') {
    return { entitlement: null, tier: 'admin' as const };
  }

  const entitlement = await readUserEntitlement(input.user.id, now);
  if (entitlement?.features[input.feature]) {
    const plan = readPlan(entitlement.planId);
    if (plan) {
      assertPaidUsageLimit(input.user.id, input.feature, plan, now);
    }
    recordUsage({
      feature: input.feature,
      metadata: { ...input.metadata, accessTier: 'paid' },
      model: input.model,
      now,
      userId: input.user.id,
    });
    return { entitlement, tier: 'paid' as const };
  }

  assertFreeUsageLimit(input.user.id, input.feature, now);
  recordUsage({
    feature: input.feature,
    metadata: { ...input.metadata, accessTier: 'free' },
    model: input.model,
    now,
    userId: input.user.id,
  });

  return { entitlement: null, tier: 'free' as const };
}
