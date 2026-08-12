export const LICENSE_FEATURES = [
  'chat',
  'studio',
  'plan_generate',
  'assessment_generate',
] as const;

export type LicenseFeature = (typeof LICENSE_FEATURES)[number];

export type LicenseFeatureMap = Record<LicenseFeature, boolean>;

export type LicenseCardStatus = 'expired' | 'redeemed' | 'revoked' | 'unused';

export type UserEntitlementStatus = 'active' | 'expired' | 'revoked';

export const LICENSE_FEATURE_LABELS: Record<LicenseFeature, string> = {
  assessment_generate: '阶段测评',
  chat: 'AI 答疑',
  plan_generate: '学习计划',
  studio: 'AI 工作台',
};

export const FREE_FEATURE_LIMITS: Record<
  LicenseFeature,
  { limit: number; period: 'day' | 'lifetime' }
> = {
  assessment_generate: { limit: 1, period: 'lifetime' },
  chat: { limit: 5, period: 'day' },
  plan_generate: { limit: 1, period: 'lifetime' },
  studio: { limit: 0, period: 'lifetime' },
};

export interface LicensePlan {
  dailyChatLimit: number | null;
  durationDays: number;
  features: LicenseFeatureMap;
  id: string;
  isActive: boolean;
  monthlyChatLimit: number | null;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface LicenseCard {
  batchId: string | null;
  batchName: string | null;
  codeSuffix: string;
  createdAt: number;
  id: string;
  maxRedemptions: number;
  note: string | null;
  planId: string;
  planName: string;
  redeemedAt: number | null;
  redeemedByDisplayName: string | null;
  redeemedByUserId: string | null;
  redeemedByUsername: string | null;
  redeemedCount: number;
  revokedAt: number | null;
  status: LicenseCardStatus;
  validFrom: number | null;
  validUntil: number | null;
}

export interface UserEntitlement {
  createdAt: number;
  expiresAt: number;
  features: LicenseFeatureMap;
  id: string;
  planId: string;
  planName: string;
  sourceCardId: string | null;
  startsAt: number;
  status: UserEntitlementStatus;
  updatedAt: number;
  userDisplayName: string | null;
  userId: string;
  username: string | null;
}

export interface GeneratedLicenseCard extends LicenseCard {
  code: string;
}

export interface LicenseAdminSummary {
  cards: LicenseCard[];
  entitlements: UserEntitlement[];
  plans: LicensePlan[];
}

export function createEmptyLicenseFeatures(): LicenseFeatureMap {
  return {
    assessment_generate: false,
    chat: false,
    plan_generate: false,
    studio: false,
  };
}

export function normalizeLicenseFeatures(input: unknown): LicenseFeatureMap {
  const features = createEmptyLicenseFeatures();

  if (Array.isArray(input)) {
    for (const value of input) {
      if (typeof value === 'string' && value in features) {
        features[value as LicenseFeature] = true;
      }
    }

    return features;
  }

  if (input && typeof input === 'object') {
    for (const feature of LICENSE_FEATURES) {
      features[feature] =
        (input as Record<string, unknown>)[feature] === true ||
        (input as Record<string, unknown>)[feature] === 1 ||
        (input as Record<string, unknown>)[feature] === '1';
    }
  }

  return features;
}

export function parseLicenseFeaturesJson(value: unknown): LicenseFeatureMap {
  if (typeof value !== 'string') {
    return createEmptyLicenseFeatures();
  }

  try {
    return normalizeLicenseFeatures(JSON.parse(value));
  } catch {
    return createEmptyLicenseFeatures();
  }
}

export function serializeLicenseFeatures(features: LicenseFeatureMap) {
  return JSON.stringify(normalizeLicenseFeatures(features));
}

export function listEnabledLicenseFeatures(features: LicenseFeatureMap) {
  return LICENSE_FEATURES.filter((feature) => features[feature]);
}

export function formatLicenseFeatureLabels(features: LicenseFeatureMap) {
  const labels = listEnabledLicenseFeatures(features).map(
    (feature) => LICENSE_FEATURE_LABELS[feature],
  );

  return labels.length > 0 ? labels.join('、') : '无高级功能';
}
