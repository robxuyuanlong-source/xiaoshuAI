import type { LearningPlanDraft } from './learningPlan.ts';
import type { LearningPlanGenerationInput } from './learningPlanPrompts.ts';

/** 为离线演示提供固定结构，内容只依赖用户目标，不伪造模型输出。 */
export function createDemoLearningPlan(input: LearningPlanGenerationInput): LearningPlanDraft {
  const goal = input.goal.trim();
  return {
    goal,
    sourceMaterialSummary: input.materialsSummary?.trim() || null,
    title: `能力目标：${goal.slice(0, 32)}`,
    stages: [
      {
        description: '校准关键术语、前置知识和当前真实起点。',
        estimatedMinutes: 60,
        objectives: [
          { id: 'baseline-concept', required: true, title: '解释核心概念与边界', type: 'concept' },
          { id: 'baseline-example', required: true, title: '完成一个最小验证例', type: 'application' },
        ],
        passCriteria: {
          fatalMisconceptionsAllowed: 0,
          minimumObjectiveScore: 0.7,
          needsTransferQuestion: false,
          requiredObjectivesMustPass: true,
        },
        prerequisites: [],
        studyActions: ['阅读术语卡并用自己的话复述', '完成一个最小示例并记录疑问'],
        title: '校准起点',
      },
      {
        description: '建立稳定方法，并通过标准任务检查能否独立完成。',
        estimatedMinutes: 120,
        objectives: [
          { id: 'method-standard', required: true, title: '独立执行标准方法', type: 'application' },
          { id: 'method-explain', required: true, title: '说明每一步的依据', type: 'concept' },
        ],
        passCriteria: {
          fatalMisconceptionsAllowed: 0,
          minimumObjectiveScore: 0.75,
          needsTransferQuestion: true,
          requiredObjectivesMustPass: true,
        },
        prerequisites: ['完成起点校准'],
        studyActions: ['跟随导学完成标准任务', '独立重做并对照步骤', '进入交互实验观察参数变化'],
        title: '建立方法',
      },
      {
        description: '把方法迁移到新情境，形成可复用的检查清单。',
        estimatedMinutes: 120,
        objectives: [
          { id: 'transfer-task', required: true, title: '完成一个变式或真实任务', type: 'transfer' },
          { id: 'transfer-review', required: true, title: '归纳错误模式与检查策略', type: 'application' },
        ],
        passCriteria: {
          fatalMisconceptionsAllowed: 0,
          minimumObjectiveScore: 0.8,
          needsTransferQuestion: true,
          requiredObjectivesMustPass: true,
        },
        prerequisites: ['能够独立执行标准方法'],
        studyActions: ['完成针对性变式练习', '提交阶段测评', '根据个人报告回补薄弱点'],
        title: '迁移与复盘',
      },
    ],
  };
}
