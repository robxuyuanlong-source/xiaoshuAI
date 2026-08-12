import type { LearningPlanEvaluation } from './learningPlan';

/** 当作答证据不完整时，禁止把模型的乐观结果直接当作阶段通过。 */
export function applyAssessmentUncertaintyPolicy(
  evaluation: LearningPlanEvaluation,
  answeredQuestions: number,
  totalQuestions: number,
) {
  if (answeredQuestions >= totalQuestions || evaluation.result !== 'pass') return evaluation;

  return {
    ...evaluation,
    nextActions: [
      '补全未作答题目后重新测评，以获得稳定的阶段结论。',
      ...evaluation.nextActions,
    ].slice(0, 6),
    result: 'review' as const,
    summary: `作答证据不完整，当前结果仅作为复习建议。${evaluation.summary}`,
  };
}
