import type { LearningPlanStage } from './learningPlan.ts';
import {
  detectLearningDomainFromStage,
  LEARNING_DOMAIN_GUIDANCE,
  LEARNING_DOMAIN_LABELS,
  LEARNING_DOMAIN_TASK_GUIDANCE,
  MATH_FORMULA_EXPLANATION_GUIDANCE,
  MATH_RESPONSE_STRUCTURE_GUIDANCE,
} from './learningDomain.ts';

export function buildLearningStageKickoffPrompt(
  planTitle: string,
  stage: LearningPlanStage,
  options?: { isResume?: boolean },
) {
  const opening = options?.isResume
    ? `我现在继续学习这个计划中的当前阶段：${planTitle} - 第 ${stage.stageIndex + 1} 阶段《${stage.title}》。`
    : `我现在正式开始学习这个计划中的当前阶段：${planTitle} - 第 ${stage.stageIndex + 1} 阶段《${stage.title}》。`;
  const domain = detectLearningDomainFromStage(stage);

  return [
    opening,
    '请你不要等我继续追问，直接带我进入这一阶段的引导式学习。',
    `当前阶段更偏向：${LEARNING_DOMAIN_LABELS[domain]}`,
    '请按下面顺序组织这次导学：',
    '1. 先用几句话说明这个阶段要解决什么问题。',
    '2. 告诉我这一阶段的学习路径和完成标准。',
    '3. 如果需要前置知识，先补最必要的部分。',
    '4. 从第一步正式开始讲，不要只给目录。',
    '5. 最后给我一个很小的检查题或思考题，确认我有没有跟上。',
    `当前阶段目标：${stage.objectives.map((objective) => objective.title).join('；')}`,
    `建议学习动作：${stage.studyActions.join('；') || '请你帮我安排一个合适的起步顺序。'}`,
    `前置知识：${stage.prerequisites.join('；') || '如果没有明显前置知识，就直接开始。'}`,
    '',
    '领域化导学要求：',
    ...LEARNING_DOMAIN_GUIDANCE[domain],
    ...LEARNING_DOMAIN_TASK_GUIDANCE[domain].stage_tutoring,
    ...(domain === 'math'
      ? [
          '',
          '数学细讲稳定骨架：',
          ...MATH_RESPONSE_STRUCTURE_GUIDANCE,
          '',
          '遇到公式时的固定拆法：',
          ...MATH_FORMULA_EXPLANATION_GUIDANCE,
        ]
      : []),
  ].join('\n');
}

export function buildLearningStageQuickCheckPrompt(
  planTitle: string,
  stage: LearningPlanStage,
) {
  const domain = detectLearningDomainFromStage(stage);

  return [
    `请围绕学习计划「${planTitle}」的当前阶段：第 ${stage.stageIndex + 1} 阶段《${stage.title}》，带我做一次轻量快速自检。`,
    `当前阶段更偏向：${LEARNING_DOMAIN_LABELS[domain]}`,
    '请严格按下面方式进行：',
    '1. 只出 1 道 1-3 分钟能回答的小题，不要一次给整套题。',
    '2. 优先用低输入成本形式：选择、判断、填空、排序或一句话解释；不要要求我长篇书写。',
    '3. 出题后立刻停下等待我回答，不要先公布答案或解析。',
    '4. 我回答后，请先判断“基本正确/部分正确/需要再想一步”，再给一个短反馈。',
    '5. 如果我答错，先给一个提示或追问，不要直接把完整答案塞给我。',
    '6. 反馈后再决定是否继续追问下一小步，保持像聊天一样轻松。',
    `当前阶段目标：${stage.objectives.map((objective) => objective.title).join('；')}`,
    `当前建议动作：${stage.studyActions.join('；') || '按当前阶段目标选择最小自检点。'}`,
    ...(stage.latestProgressNote?.weakPoints.length
      ? [`优先照顾这些卡点：${stage.latestProgressNote.weakPoints.join('；')}`]
      : []),
    '',
    '领域化出题要求：',
    ...LEARNING_DOMAIN_TASK_GUIDANCE[domain].problem_solving,
  ].join('\n');
}
