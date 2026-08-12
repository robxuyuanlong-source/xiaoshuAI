import {
  summarizeAgentPayload,
  type AgentToolName,
  type AgentWorkflowStatus,
} from './agentWorkflow.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const STEP_GAP_MS = 6 * 1000;

interface DemoStepSeed {
  durationMs: number;
  errorCode?: string;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  step: AgentWorkflowStatus;
  toolName: AgentToolName;
}

interface DemoChainSeed {
  dayOffset: number;
  minuteOffset: number;
  steps: DemoStepSeed[];
  workflowType: string;
}

export interface DemoAgentWorkflowEventRow {
  createdAt: number;
  durationMs: number;
  errorCode: string | null;
  id: string;
  inputSummary: string;
  resultSummary: string | null;
  status: 'completed' | 'failed';
  step: AgentWorkflowStatus;
  toolName: AgentToolName;
  userId: string;
  workflowId: string;
  workflowType: string;
}

/**
 * 演示账号的 Agent 调用链脚本。每条链对应一次真实产品里会发生的任务闭环，
 * 步骤顺序遵守 ALLOWED_TRANSITIONS，耗时取自评测报告里的实测量级。
 * payload 里显式带上 demoSeed 标记，评委在轨迹面板上能直接看出这是模拟数据而非真实调用。
 */
const DEMO_CHAINS: DemoChainSeed[] = [
  {
    dayOffset: 6,
    minuteOffset: 45,
    steps: [
      {
        durationMs: 410,
        payload: { demoSeed: true, learningDirection: 'computer_science', source: 'demo_seed' },
        result: { adultConfirmed: true, foundationLevel: 'working', hasGoalContext: true },
        step: 'intake',
        toolName: 'profile.read',
      },
      {
        durationMs: 680,
        payload: { conceptConfidence: 2, demoSeed: true, practiceFluency: 2, transferConfidence: 1 },
        result: { readinessScore: 0.42, recommendedStartStageIndex: 0, suggestedPace: 'steady' },
        step: 'diagnosing',
        toolName: 'diagnosis.score',
      },
      {
        durationMs: 1140,
        payload: { demoSeed: true, query: '卷积神经网络 CIFAR-10 迁移学习', topK: 8 },
        result: { matchedTopicCount: 7, prerequisiteChainDepth: 3 },
        step: 'planning',
        toolName: 'knowledge.search',
      },
      {
        durationMs: 24_800,
        payload: {
          demoSeed: true,
          goal: '6 周内使用 PyTorch 独立完成一个 CIFAR-10 卷积神经网络项目',
          weekBudgetHours: 8,
        },
        result: { estimatedMinutes: 1200, stageCount: 5, structureValid: true },
        step: 'planning',
        toolName: 'plan.generate',
      },
    ],
    workflowType: 'learning_cycle',
  },
  {
    dayOffset: 5,
    minuteOffset: 120,
    steps: [
      {
        durationMs: 15_600,
        payload: { demoSeed: true, stageIndex: 0, stageTitle: '图像张量与卷积直觉', teachingMode: 'guided' },
        result: { askedCheckQuestion: true, referencedObjectiveCount: 3 },
        step: 'teaching',
        toolName: 'tutor.teach',
      },
      {
        durationMs: 240,
        payload: { demoSeed: true, objectiveId: 'cnn-output-shape', stageIndex: 0 },
        result: { templateId: 'conv-output-shape-playground' },
        step: 'experimenting',
        toolName: 'interactive.select',
      },
      {
        durationMs: 18_900,
        payload: { demoSeed: true, questionCount: 2, stageIndex: 0 },
        result: { questionCount: 2, rubricCount: 3, schemaValid: true },
        step: 'assessing',
        toolName: 'assessment.create',
      },
      {
        durationMs: 21_400,
        payload: { answeredQuestionCount: 2, demoSeed: true, stageIndex: 0 },
        result: { fatalMisconceptionCount: 0, overallScore: 0.89, result: 'pass' },
        step: 'assessing',
        toolName: 'assessment.grade',
      },
      {
        durationMs: 310,
        payload: { demoSeed: true, masteredConceptCount: 5, stageIndex: 0 },
        result: { masteredConcepts: 5, weakPoints: 1 },
        step: 'updating_memory',
        toolName: 'memory.update',
      },
    ],
    workflowType: 'learning_cycle',
  },
  {
    dayOffset: 3,
    minuteOffset: 95,
    steps: [
      {
        durationMs: 17_200,
        payload: { demoSeed: true, stageIndex: 1, stageTitle: '搭建可运行的 CNN', teachingMode: 'guided' },
        result: { askedCheckQuestion: true, referencedObjectiveCount: 3 },
        step: 'teaching',
        toolName: 'tutor.teach',
      },
      {
        durationMs: 350,
        payload: { demoSeed: true, mode: 'foundation', stageIndex: 1 },
        result: { drillCount: 4, modeCount: 2 },
        step: 'practicing',
        toolName: 'practice.create',
      },
      {
        durationMs: 20_100,
        payload: { demoSeed: true, questionCount: 2, stageIndex: 1 },
        result: { questionCount: 2, rubricCount: 3, schemaValid: true },
        step: 'assessing',
        toolName: 'assessment.create',
      },
      {
        durationMs: 23_500,
        payload: { answeredQuestionCount: 2, demoSeed: true, stageIndex: 1 },
        result: { fatalMisconceptionCount: 0, overallScore: 0.87, result: 'pass' },
        step: 'assessing',
        toolName: 'assessment.grade',
      },
      {
        durationMs: 290,
        payload: { demoSeed: true, masteredConceptCount: 5, stageIndex: 1 },
        result: { masteredConcepts: 5, weakPoints: 1 },
        step: 'updating_memory',
        toolName: 'memory.update',
      },
    ],
    workflowType: 'learning_cycle',
  },
  {
    dayOffset: 1,
    minuteOffset: 150,
    steps: [
      {
        durationMs: 19_800,
        payload: { demoSeed: true, stageIndex: 2, stageTitle: '训练、评估与过拟合诊断', teachingMode: 'socratic' },
        result: { askedCheckQuestion: true, referencedObjectiveCount: 3 },
        step: 'teaching',
        toolName: 'tutor.teach',
      },
      {
        durationMs: 12_400,
        errorCode: 'AssessmentSchemaError',
        payload: { demoSeed: true, questionCount: 3, stageIndex: 2 },
        step: 'assessing',
        toolName: 'assessment.create',
      },
      {
        durationMs: 22_600,
        payload: { demoSeed: true, questionCount: 3, retryOf: 'schema_validation', stageIndex: 2 },
        result: { questionCount: 3, rubricCount: 3, schemaValid: true },
        step: 'assessing',
        toolName: 'assessment.create',
      },
      {
        durationMs: 25_100,
        payload: { answeredQuestionCount: 3, demoSeed: true, stageIndex: 2 },
        result: { fatalMisconceptionCount: 0, overallScore: 0.68, result: 'review' },
        step: 'assessing',
        toolName: 'assessment.grade',
      },
      {
        durationMs: 340,
        payload: { demoSeed: true, stageIndex: 2, weakPointCount: 3 },
        result: { masteredConcepts: 5, weakPoints: 3 },
        step: 'updating_memory',
        toolName: 'memory.update',
      },
    ],
    workflowType: 'learning_cycle',
  },
  {
    dayOffset: 0,
    minuteOffset: 90,
    steps: [
      {
        durationMs: 1_060,
        payload: { demoSeed: true, query: '数据增强 验证集隔离 Dropout train eval', topK: 6 },
        result: { matchedTopicCount: 4, prerequisiteChainDepth: 2 },
        step: 'planning',
        toolName: 'knowledge.search',
      },
      {
        durationMs: 16_100,
        payload: { demoSeed: true, stageIndex: 2, stageTitle: '训练、评估与过拟合诊断', teachingMode: 'socratic' },
        result: { askedCheckQuestion: true, referencedWeakPointCount: 3 },
        step: 'teaching',
        toolName: 'tutor.teach',
      },
      {
        durationMs: 260,
        payload: { demoSeed: true, objectiveId: 'cnn-overfitting', stageIndex: 2 },
        result: { templateId: 'overfitting-curve-inspector' },
        step: 'experimenting',
        toolName: 'interactive.select',
      },
      {
        durationMs: 380,
        payload: { demoSeed: true, mode: 'weak-point', stageIndex: 2 },
        result: { drillCount: 3, modeCount: 2 },
        step: 'practicing',
        toolName: 'practice.create',
      },
    ],
    workflowType: 'tutoring',
  },
];

/**
 * 生成演示账号的工作流事件行。ID 由 userId 和序号推导，重复播种不会产生重复记录，
 * 便于 `npm run demo:seed:cnn` 在清库后反复执行。
 */
export function buildDemoAgentWorkflowEventRows(
  userId: string,
  now: number,
): DemoAgentWorkflowEventRow[] {
  const rows: DemoAgentWorkflowEventRow[] = [];

  DEMO_CHAINS.forEach((chain, chainIndex) => {
    const workflowId = `demo-trace-${userId}-${chainIndex + 1}`;
    let cursor = now - chain.dayOffset * DAY_MS - chain.minuteOffset * MINUTE_MS;

    chain.steps.forEach((step, stepIndex) => {
      rows.push({
        createdAt: cursor,
        durationMs: step.durationMs,
        errorCode: step.errorCode ?? null,
        id: `${workflowId}-${stepIndex + 1}`,
        inputSummary: summarizeAgentPayload(step.payload),
        resultSummary: step.result ? summarizeAgentPayload(step.result) : null,
        status: step.errorCode ? 'failed' : 'completed',
        step: step.step,
        toolName: step.toolName,
        userId,
        workflowId,
        workflowType: chain.workflowType,
      });
      cursor += step.durationMs + STEP_GAP_MS;
    });
  });

  return rows;
}
