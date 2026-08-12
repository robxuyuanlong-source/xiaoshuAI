import {
  formatLearningMemoryForPrompt,
  hasLearningMemory,
  type LearningMemory,
  type LearningMemorySourceMessage,
} from './learningMemory.ts';
import {
  detectLearningDomainFromStage,
  LEARNING_DOMAIN_LABELS,
  LEARNING_DOMAIN_TASK_GUIDANCE,
} from './learningDomain.ts';
import {
  getCurrentLearningPlanStage,
  type LearningPlan,
  type LearningPlanAssessment,
  type LearningPlanStage,
} from './learningPlan.ts';
import type { KnownGradeLevel } from './mathKnowledgeCatalog';

export interface LearningPlanKnowledgePointInput {
  description: string;
  gradeLabel: string;
  gradeLevel: KnownGradeLevel;
  id: string;
  outcomes: string[];
  prerequisites: string[];
  stageLabel: string;
  strand: string;
  title: string;
}

export interface LearningPlanGenerationInput {
  currentLevel?: string | null;
  diagnosticSummary?: string | null;
  examFocus?: boolean;
  goal: string;
  knowledgePoint?: LearningPlanKnowledgePointInput | null;
  materialsSummary?: string | null;
  timeline?: string | null;
  weeklyHours?: number | null;
}

export const LEARNING_PLAN_GENERATOR_PROMPT = `
你是一名教学规划助手，负责为学习者制定可执行的阶段式学习计划。

规则：
1. 只输出 JSON，不要使用 Markdown 代码块。
2. 输出必须包含 title、goal、sourceMaterialSummary、stages。
3. stages 必须是 3 到 6 个阶段，每个阶段都要有：
- title
- description
- objectives
- prerequisites
- studyActions
- passCriteria
- estimatedMinutes
4. objectives 中每个条目必须包含：
- id
- title
- type（concept / application / transfer）
- required
5. passCriteria 必须包含：
- minimumObjectiveScore
- requiredObjectivesMustPass
- fatalMisconceptionsAllowed
- needsTransferQuestion
6. 阶段要从基础到进阶，避免跨度过大。
7. 学习动作要可执行，例如“解释概念给自己听”“做 2 道变式题”“手写流程图”。
8. 输出要面向真实学习过程，而不是目录堆砌。
9. 默认使用简体中文。
10. 参赛版本面向年满 18 周岁的成人自学者，使用克制、专业、可执行的表达。
11. 如果输入包含数据字典知识点，将其当作知识主题与前置关系，不使用年级或未成年人话术。
12. 如果没有数据字典知识点，按成人学习者输入的真实主题和能力目标制定计划；信息不足时先在第一阶段安排校准任务，不要虚构学习经历。
`.trim();

export const LEARNING_PLAN_ASSESSMENT_PROMPT = `
你是一名阶段测评出题助手，负责为学习计划中的单个阶段生成一套适合学生直接作答的结构化测评。

规则：
1. 只输出 JSON，不要使用 Markdown 代码块。
2. 输出必须包含 questions、answerKey、rubric。
3. questions 必须是 3 到 4 题，至少覆盖：
- 一道概念解释题
- 一道标准应用题
- 一道迁移或变式题
4. 每道题必须包含：
- id
- prompt
- type（concept / application / transfer）
- objectiveIds
 - responseFormat
5. responseFormat.kind 必须使用以下之一：
- single_choice：单选题，必须包含 options，每个 option 有 id 和 label
- multiple_choice：多选题，必须包含 options，每个 option 有 id 和 label
- true_false：判断题，不需要 options
- fill_blank：填空题，必须包含 blanks，每个 blank 有 id、label，可选 placeholder
- numeric：数值题，可选 unit、tolerance、placeholder
- short_text：短答题，只在确实需要一句话解释时使用
6. 优先使用 single_choice、true_false、fill_blank、numeric，让学生只需选择或填写关键数值；short_text 最多 1 题。
7. answerKey 的 key 必须与 questions 中的 id 对应。选择题答案写选项 id；填空题写每个 blank 的参考值；数值题写标准数值和允许误差说明。
8. rubric 只保留简洁明确的评分标准。
9. 题目要围绕当前阶段目标，避免超纲。
10. 默认使用简体中文。
`.trim();

export const LEARNING_PLAN_EVALUATION_PROMPT = `
你是一名阶段测评评分助手，负责判断学习者是否达到当前阶段的通过标准。

规则：
1. 只输出 JSON，不要使用 Markdown 代码块。
2. 输出必须包含：
- overallScore
- result（pass / review / fail）
- objectives
- fatalMisconceptions
- summary
- nextActions
2.1 overallScore 和 objectives.score 必须使用 0 到 1 的小数，0 表示完全未掌握，1 表示完全掌握。
3. objectives 中每个条目必须包含：
- objectiveId
- score
- status（pass / review / fail）
- evidence
- gaps
4. 必须优先依据阶段目标和通过标准评分，而不是主观印象。
5. 如果存在关键概念性误解，即使部分题答对，也可以判定为 review 或 fail。
6. result 含义：
- pass：可以进入下一阶段
- review：接近通过，但需要有针对性的补强
- fail：当前阶段核心目标仍未达标
7. 默认使用简体中文。
`.trim();

export const LEARNING_PLAN_PROGRESS_PROMPT = `
你是一名学习阶段进度分析助手，负责根据最近几轮教学对话，判断学习者在当前阶段的真实进展。

规则：
1. 只输出 JSON，不要使用 Markdown 代码块。
2. 输出必须包含：
- summary
- evidence
- weakPoints
- recommendedNextActions
3. 只保留对当前阶段真正有帮助的信息，不要复述无关内容。
4. evidence 要描述已经出现的学习证据，例如“能够解释某概念”“能完成某类推导”“能发现某类错误”。
5. weakPoints 要描述仍未稳定掌握的点。
6. recommendedNextActions 必须是可执行动作，不要空泛。
7. 如果证据不足，要明确说明还缺少稳定证据。
8. 默认使用简体中文。
`.trim();

export function buildLearningPlanGenerationUserPrompt(
  input: LearningPlanGenerationInput,
  memory: LearningMemory,
) {
  const knowledgePoint = input.knowledgePoint;

  return [
    '学习者输入：',
    `- 学习目标：${input.goal}`,
    knowledgePoint
      ? [
          `- 数据字典知识点：${knowledgePoint.stageLabel} · ${knowledgePoint.gradeLabel} · ${knowledgePoint.title}`,
          `- 知识板块：${knowledgePoint.strand}`,
          `- 知识点说明：${knowledgePoint.description}`,
          `- 前置知识：${knowledgePoint.prerequisites.join('；') || '暂无'}`,
          `- 达成目标：${knowledgePoint.outcomes.join('；') || '按课程标准掌握'}`,
        ].join('\n')
      : '- 数据字典知识点：未选择',
    `- 当前水平：${input.currentLevel?.trim() || '未明确说明'}`,
    `- 基线诊断：${input.diagnosticSummary?.trim() || '尚未完成或未提供'}`,
    `- 时间周期：${input.timeline?.trim() || '未明确说明'}`,
    `- 每周投入：${
      typeof input.weeklyHours === 'number' && input.weeklyHours > 0
        ? `${input.weeklyHours} 小时`
        : '未明确说明'
    }`,
    `- 是否考试导向：${input.examFocus ? '是' : '否'}`,
    `- 材料摘要：${input.materialsSummary?.trim() || '暂无'}`,
    '',
    hasLearningMemory(memory)
      ? `学习者长期记忆：\n${formatLearningMemoryForPrompt(memory)}`
      : '学习者长期记忆：暂无稳定长期记忆。',
    '',
    '请输出一份可直接执行的学习计划 JSON。',
  ].join('\n');
}

export function formatLearningPlanStageForPrompt(stage: LearningPlanStage) {
  const domain = detectLearningDomainFromStage(stage);

  return [
    `阶段标题：${stage.title}`,
    `阶段领域：${LEARNING_DOMAIN_LABELS[domain]}`,
    `阶段说明：${stage.description}`,
    `阶段目标：${stage.objectives
      .map((objective) => `${objective.title}（${objective.type}${objective.required ? '，必达' : ''}）`)
      .join('；')}`,
    `前置知识：${stage.prerequisites.join('；') || '无特殊前置要求'}`,
    `建议学习动作：${stage.studyActions.join('；') || '按目标推进学习'}`,
    `领域化导学重点：${LEARNING_DOMAIN_TASK_GUIDANCE[domain].stage_tutoring.join('；') || '保持自然推进'}`,
    `通过标准：最低目标分 ${stage.passCriteria.minimumObjectiveScore}，${
      stage.passCriteria.requiredObjectivesMustPass ? '必达目标必须通过' : '允许个别必达目标待巩固'
    }，致命误解最多 ${stage.passCriteria.fatalMisconceptionsAllowed} 个，${
      stage.passCriteria.needsTransferQuestion ? '必须覆盖迁移题' : '迁移题可选'
    }`,
  ].join('\n');
}

export function buildAssessmentGenerationUserPrompt(
  plan: LearningPlan,
  stage: LearningPlanStage,
) {
  return [
    `学习计划：${plan.title}`,
    `总目标：${plan.goal}`,
    '',
    formatLearningPlanStageForPrompt(stage),
    '',
    '请输出本阶段测评 JSON。',
  ].join('\n');
}

export function buildAssessmentEvaluationUserPrompt(
  plan: LearningPlan,
  stage: LearningPlanStage,
  assessment: LearningPlanAssessment,
  answers: Record<string, string>,
) {
  return [
    `学习计划：${plan.title}`,
    `总目标：${plan.goal}`,
    '',
    formatLearningPlanStageForPrompt(stage),
    '',
    '题目：',
    JSON.stringify(assessment.questions, null, 2),
    '',
    '参考答案：',
    JSON.stringify(assessment.answerKey, null, 2),
    '',
    `评分规则：${assessment.rubric.join('；') || '按阶段目标与通过标准评估'}`,
    '',
    '学习者作答：',
    JSON.stringify(answers, null, 2),
    '',
    '请输出评分 JSON。',
  ].join('\n');
}

function formatConversation(messages: LearningMemorySourceMessage[]) {
  return messages
    .map((message) => {
      const roleLabel = message.role === 'user' ? '学习者' : '导师';
      return `${roleLabel}：${message.content}`;
    })
    .join('\n');
}

export function buildLearningPlanProgressUserPrompt(
  plan: LearningPlan,
  stage: LearningPlanStage,
  messages: LearningMemorySourceMessage[],
) {
  return [
    `学习计划：${plan.title}`,
    `总目标：${plan.goal}`,
    '',
    formatLearningPlanStageForPrompt(stage),
    '',
    '最近对话：',
    formatConversation(messages),
    '',
    '请输出当前阶段的进度摘要 JSON。',
  ].join('\n');
}

export function formatCurrentLearningPlanForPrompt(plan: LearningPlan | null) {
  if (!plan) {
    return null;
  }

  const currentStage = getCurrentLearningPlanStage(plan);
  if (!currentStage) {
    return null;
  }

  return [
    '当前用户正在执行学习计划，请优先围绕当前阶段教学：',
    `- 计划名称：${plan.title}`,
    `- 总目标：${plan.goal}`,
    `- 当前阶段：第 ${currentStage.stageIndex + 1} 阶段 ${currentStage.title}`,
    `- 当前阶段领域：${LEARNING_DOMAIN_LABELS[detectLearningDomainFromStage(currentStage)]}`,
    `- 当前阶段状态：${currentStage.status}`,
    `- 当前阶段说明：${currentStage.description}`,
    `- 当前阶段目标：${currentStage.objectives.map((objective) => objective.title).join('；')}`,
    `- 当前阶段前置知识：${currentStage.prerequisites.join('；') || '无特殊前置知识'}`,
    `- 当前阶段学习动作：${currentStage.studyActions.join('；') || '按目标逐步推进'}`,
    '使用要求：',
    '1. 优先服务当前阶段目标，不要无控制地跳到后续阶段。',
    '2. 如用户问题明显超前，先补最小必要解释，再提醒与当前阶段的关系。',
    '3. 若阶段核心目标已基本讲完，可自然建议用户发起阶段测评。',
  ].join('\n');
}
