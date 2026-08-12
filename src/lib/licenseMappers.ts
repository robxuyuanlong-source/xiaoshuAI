import {
  parseLicenseFeaturesJson,
  type LicenseCard,
  type LicenseCardStatus,
  type LicensePlan,
  type UserEntitlement,
  type UserEntitlementStatus,
} from './licenseTypes.ts';

function nullableNumber(value: unknown) {
  return value === null || value === undefined ? null : Number(value);
}

function nullableString(value: unknown) {
  return value === null || value === undefined ? null : String(value);
}

function normalizeCardStatus(value: unknown): LicenseCardStatus {
  return value === 'redeemed' ||
    value === 'revoked' ||
    value === 'expired' ||
    value === 'unused'
    ? value
    : 'unused';
}

function normalizeEntitlementStatus(value: unknown): UserEntitlementStatus {
  return value === 'expired' || value === 'revoked' || value === 'active'
    ? value
    : 'expired';
}

export function mapLicensePlan(row: Record<string, unknown>): LicensePlan {
  return {
    createdAt: Number(row.created_at),
    dailyChatLimit: nullableNumber(row.daily_chat_limit),
    durationDays: Number(row.duration_days),
    features: parseLicenseFeaturesJson(row.features_json),
    id: String(row.id),
    isActive: Number(row.is_active) === 1,
    monthlyChatLimit: nullableNumber(row.monthly_chat_limit),
    name: String(row.name),
    updatedAt: Number(row.updated_at),
  };
}

export function mapLicenseCard(row: Record<string, unknown>): LicenseCard {
  return {
    batchId: nullableString(row.batch_id),
    batchName: nullableString(row.batch_name),
    codeSuffix: String(row.code_suffix),
    createdAt: Number(row.created_at),
    id: String(row.id),
    maxRedemptions: Number(row.max_redemptions),
    note: nullableString(row.note),
    planId: String(row.plan_id),
    planName: String(row.plan_name),
    redeemedAt: nullableNumber(row.redeemed_at),
    redeemedByDisplayName: nullableString(row.redeemed_by_display_name),
    redeemedByUserId: nullableString(row.redeemed_by_user_id),
    redeemedByUsername: nullableString(row.redeemed_by_username),
    redeemedCount: Number(row.redeemed_count),
    revokedAt: nullableNumber(row.revoked_at),
    status: normalizeCardStatus(row.status),
    validFrom: nullableNumber(row.valid_from),
    validUntil: nullableNumber(row.valid_until),
  };
}

export function mapUserEntitlement(
  row: Record<string, unknown>,
): UserEntitlement {
  return {
    createdAt: Number(row.created_at),
    expiresAt: Number(row.expires_at),
    features: parseLicenseFeaturesJson(row.features_json),
    id: String(row.id),
    planId: String(row.plan_id),
    planName: String(row.plan_name),
    sourceCardId: nullableString(row.source_card_id),
    startsAt: Number(row.starts_at),
    status: normalizeEntitlementStatus(row.status),
    updatedAt: Number(row.updated_at),
    userDisplayName: nullableString(row.user_display_name),
    userId: String(row.user_id),
    username: nullableString(row.username),
  };
}
