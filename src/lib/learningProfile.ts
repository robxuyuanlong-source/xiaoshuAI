export type FoundationLevel =
  | 'starting'
  | 'refreshing'
  | 'working'
  | 'advanced';

export type LearningDirection =
  | 'mathematics'
  | 'statistics'
  | 'algorithms'
  | 'computer_science'
  | 'custom';

export const FOUNDATION_LEVEL_OPTIONS = [
  { value: 'starting', label: '从零开始' },
  { value: 'refreshing', label: '学过但需要重建' },
  { value: 'working', label: '有基础，想系统提升' },
  { value: 'advanced', label: '已有实践，解决进阶问题' },
] as const satisfies ReadonlyArray<{ label: string; value: FoundationLevel }>;

export const LEARNING_DIRECTION_OPTIONS = [
  { value: 'mathematics', label: '数学与定量基础' },
  { value: 'statistics', label: '统计与数据分析' },
  { value: 'algorithms', label: '算法与逻辑训练' },
  { value: 'computer_science', label: '计算机科学基础' },
  { value: 'custom', label: '其他专业或工作主题' },
] as const satisfies ReadonlyArray<{ label: string; value: LearningDirection }>;

export function normalizeFoundationLevel(value: unknown): FoundationLevel | null {
  return FOUNDATION_LEVEL_OPTIONS.some((option) => option.value === value)
    ? (value as FoundationLevel)
    : null;
}

export function normalizeLearningDirection(value: unknown): LearningDirection | null {
  return LEARNING_DIRECTION_OPTIONS.some((option) => option.value === value)
    ? (value as LearningDirection)
    : null;
}

export function normalizeGoalContext(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized ? normalized.slice(0, 240) : null;
}

export function hasCompleteAdultProfile(profile: {
  adultConfirmedAt: number | null;
  foundationLevel: FoundationLevel | null;
  goalContext: string | null;
  learningDirection: LearningDirection | null;
}) {
  return Boolean(
    profile.adultConfirmedAt &&
      profile.foundationLevel &&
      profile.goalContext &&
      profile.learningDirection,
  );
}
