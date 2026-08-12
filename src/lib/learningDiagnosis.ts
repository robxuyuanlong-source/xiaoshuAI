import type { FoundationLevel, LearningDirection } from './learningProfile.ts';

export interface LearningDiagnosisAnswers {
  conceptConfidence: number;
  practiceFluency: number;
  transferConfidence: number;
}

export interface LearningDiagnosisResult {
  gaps: string[];
  readinessScore: number;
  recommendedStart: string;
  strengths: string[];
  summary: string;
}

export interface LearningDiagnosis {
  answers: LearningDiagnosisAnswers;
  createdAt: number;
  foundationLevel: FoundationLevel;
  goal: string;
  id: string;
  learningDirection: LearningDirection;
  result: LearningDiagnosisResult;
  userId: string;
}

function normalizeScore(value: unknown) {
  const score = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(score) ? Math.max(0, Math.min(3, Math.round(score))) : 0;
}

export function normalizeDiagnosisAnswers(value: unknown): LearningDiagnosisAnswers {
  const input = value && typeof value === 'object'
    ? (value as Partial<LearningDiagnosisAnswers>)
    : {};

  return {
    conceptConfidence: normalizeScore(input.conceptConfidence),
    practiceFluency: normalizeScore(input.practiceFluency),
    transferConfidence: normalizeScore(input.transferConfidence),
  };
}

export function scoreLearningDiagnosis(
  answers: LearningDiagnosisAnswers,
  foundationLevel: FoundationLevel,
): LearningDiagnosisResult {
  const rawScore =
    answers.conceptConfidence * 0.35 +
    answers.practiceFluency * 0.3 +
    answers.transferConfidence * 0.35;
  const readinessScore = Math.round((rawScore / 3) * 100);
  const strengths: string[] = [];
  const gaps: string[] = [];

  if (answers.conceptConfidence >= 2) strengths.push('能够理解并复述核心概念');
  else gaps.push('核心概念需要用例子重新建立');
  if (answers.practiceFluency >= 2) strengths.push('标准练习已有一定熟练度');
  else gaps.push('标准练习的步骤还不稳定');
  if (answers.transferConfidence >= 2) strengths.push('愿意尝试迁移到新情境');
  else gaps.push('遇到变式或真实问题时缺少迁移策略');

  const recommendedStart = readinessScore < 35 || foundationLevel === 'starting'
    ? '从关键术语、最小前置知识和一个可验证例子开始'
    : readinessScore < 70
      ? '从概念校准和一组标准练习开始，再进入变式'
      : '用一个综合任务快速校准，再集中处理薄弱点';

  return {
    gaps,
    readinessScore,
    recommendedStart,
    strengths,
    summary: `当前准备度 ${readinessScore} 分。${recommendedStart}。`,
  };
}

export function formatDiagnosisForPrompt(diagnosis: LearningDiagnosis | null) {
  if (!diagnosis) return '尚未完成基线诊断。';

  return [
    diagnosis.result.summary,
    `建议起点：${diagnosis.result.recommendedStart}`,
    `已显现优势：${diagnosis.result.strengths.join('；') || '暂未形成稳定证据'}`,
    `优先缺口：${diagnosis.result.gaps.join('；') || '暂无明显缺口'}`,
  ].join('\n');
}
