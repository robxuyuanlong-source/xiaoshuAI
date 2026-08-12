import type {
  LearningPlanAssessment,
  LearningPlanEvaluation,
  LearningPlanStage,
} from './learningPlan';

export function createDemoAssessment(stage: LearningPlanStage) {
  const objective = stage.objectives[0];
  const transferObjective = stage.objectives.find((item) => item.type === 'transfer') ?? objective;
  return {
    questions: [
      {
        id: 'demo-concept',
        objectiveIds: [objective?.id ?? 'objective-1'],
        prompt: `用一句话说明“${objective?.title ?? stage.title}”解决什么问题。`,
        responseFormat: { kind: 'short_text' as const },
        type: 'concept' as const,
      },
      {
        id: 'demo-check',
        objectiveIds: [objective?.id ?? 'objective-1'],
        prompt: '判断：只记住步骤而不能解释依据，也可以视为稳定掌握。',
        responseFormat: { kind: 'true_false' as const },
        type: 'application' as const,
      },
      {
        id: 'demo-transfer',
        objectiveIds: [transferObjective?.id ?? objective?.id ?? 'objective-1'],
        prompt: '遇到条件变化时，你会先检查哪一项前提？',
        responseFormat: {
          kind: 'single_choice' as const,
          options: [
            { id: 'a', label: '题目条件与方法前提是否一致' },
            { id: 'b', label: '答案是否与示例完全相同' },
            { id: 'c', label: '步骤数量是否最多' },
          ],
        },
        type: 'transfer' as const,
      },
    ],
    answerKey: {
      'demo-concept': '能够说明目标、适用边界和核心关系即可',
      'demo-check': 'false',
      'demo-transfer': 'a',
    },
    rubric: ['概念解释准确且不超出适用边界', '能够说明步骤依据', '迁移时先检查方法前提'],
  };
}

export function createDemoEvaluation(
  stage: LearningPlanStage,
  assessment: LearningPlanAssessment,
  answers: Record<string, string>,
): LearningPlanEvaluation {
  const correctCount = assessment.questions.filter((question) => {
    const answer = answers[question.id]?.trim().toLowerCase();
    if (!answer) return false;
    if (question.responseFormat?.kind === 'short_text') return answer.length >= 8;
    return answer === assessment.answerKey[question.id]?.trim().toLowerCase();
  }).length;
  const ratio = assessment.questions.length ? correctCount / assessment.questions.length : 0;
  const result = ratio >= 0.67 ? 'pass' : ratio >= 0.34 ? 'review' : 'fail';

  return {
    fatalMisconceptions: [],
    nextActions: result === 'pass'
      ? ['进入下一阶段并保留本阶段检查清单']
      : ['对照参考答案补全依据', '完成一组针对性练习后重新测评'],
    objectives: stage.objectives.map((objective) => ({
      evidence: [`演示测评答对 ${correctCount}/${assessment.questions.length} 题`],
      gaps: result === 'pass' ? [] : ['需要补充独立作答证据'],
      objectiveId: objective.id,
      score: ratio,
      status: result,
      title: objective.title,
    })),
    overallScore: ratio,
    result,
    summary: result === 'pass'
      ? '演示测评已达到当前阶段通过线。'
      : '当前证据尚不足以稳定通过，建议先复习再测。',
  };
}
