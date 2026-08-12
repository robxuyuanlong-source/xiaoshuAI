import type { AppPortal, GradeLevel, MathLearningStage } from './authTypes';

export const ADMIN_PORTAL_OPTIONS: Array<{
  label: string;
  value: AppPortal;
}> = [
  { value: 'admin', label: '后台管理' },
  { value: 'student', label: '学习首页' },
  { value: 'studio', label: 'AI 工作台' },
];

export const LEARNER_PORTAL_OPTIONS: Array<{
  label: string;
  value: Exclude<AppPortal, 'admin'>;
}> = [
  { value: 'student', label: '学习首页' },
  { value: 'studio', label: 'AI 工作台' },
];

export const MATH_STAGE_OPTIONS: Array<{
  label: string;
  value: Exclude<MathLearningStage, null>;
}> = [
  { value: 'primary', label: '小学' },
  { value: 'middle', label: '初中' },
  { value: 'high', label: '高中' },
];

const GRADE_LEVELS_BY_STAGE: Record<
  Exclude<MathLearningStage, null>,
  Array<{ label: string; value: GradeLevel }>
> = {
  primary: [
    { value: 'grade_1', label: '一年级' },
    { value: 'grade_2', label: '二年级' },
    { value: 'grade_3', label: '三年级' },
    { value: 'grade_4', label: '四年级' },
    { value: 'grade_5', label: '五年级' },
    { value: 'grade_6', label: '六年级' },
  ],
  middle: [
    { value: 'grade_7', label: '初一' },
    { value: 'grade_8', label: '初二' },
    { value: 'grade_9', label: '初三' },
  ],
  high: [
    { value: 'grade_10', label: '高一' },
    { value: 'grade_11', label: '高二' },
    { value: 'grade_12', label: '高三' },
  ],
};

export function getGradeLevelOptions(stage: MathLearningStage) {
  if (!stage) {
    return [];
  }

  return GRADE_LEVELS_BY_STAGE[stage];
}

export function isGradeLevelCompatible(
  stage: MathLearningStage,
  gradeLevel: GradeLevel,
) {
  if (!stage || !gradeLevel) {
    return false;
  }

  return GRADE_LEVELS_BY_STAGE[stage].some((option) => option.value === gradeLevel);
}

export function getLearnerPortalLabel(portal: AppPortal) {
  return (
    LEARNER_PORTAL_OPTIONS.find((option) => option.value === portal)?.label ?? '学习首页'
  );
}

export function getPortalLabel(portal: AppPortal) {
  return (
    ADMIN_PORTAL_OPTIONS.find((option) => option.value === portal)?.label ?? '学习首页'
  );
}

export function getMathStageLabel(stage: MathLearningStage) {
  return MATH_STAGE_OPTIONS.find((option) => option.value === stage)?.label ?? '未设置';
}

export function getGradeLevelLabel(gradeLevel: GradeLevel) {
  for (const options of Object.values(GRADE_LEVELS_BY_STAGE)) {
    const matched = options.find((option) => option.value === gradeLevel);
    if (matched) {
      return matched.label;
    }
  }

  return '未设置';
}
