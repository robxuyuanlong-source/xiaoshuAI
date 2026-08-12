import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createDemoAssessment } from '../src/lib/demoAssessment.ts';
import { createDemoLearningPlan } from '../src/lib/demoLearningPlan.ts';
import { buildLiveEvaluationReport } from '../src/lib/liveEvaluationReport.ts';
import { executeStructuredModel } from '../src/lib/modelExecution.ts';
import { createEmptyLearningMemory } from '../src/lib/learningMemory.ts';
import {
  formatLearningKnowledgeContext,
  searchLearningKnowledge,
} from '../src/lib/learningKnowledgeBase.ts';
import {
  normalizeLearningPlanDraft,
  normalizeLearningPlanEvaluation,
} from '../src/lib/learningPlan.ts';
import {
  LEARNING_PLAN_EVALUATION_PROMPT,
  LEARNING_PLAN_GENERATOR_PROMPT,
  buildAssessmentEvaluationUserPrompt,
  buildLearningPlanGenerationUserPrompt,
} from '../src/lib/learningPlanPrompts.ts';
import { readOpenAIChatCompletionConfig, readOpenAIClientConfig } from '../src/lib/modelConfig.ts';
import { assertOpenAIConfigured, getOpenAIClient } from '../src/lib/openaiClient.ts';

const PLAN_CASES = [
  {
    direction: 'computer_science',
    goal: '6 周内掌握卷积神经网络，能在 CIFAR-10 上完成训练、过拟合诊断与改进实验。',
    id: 'live-plan-cnn',
  },
  {
    direction: 'statistics',
    goal: '4 周内补齐统计推断基础，能够独立阅读工作中的 A/B 测试报告。',
    id: 'live-plan-statistics',
  },
];

const SCORE_CASES = [
  { answers: { 'demo-check': 'false', 'demo-concept': '说明目标、适用范围与边界条件。', 'demo-transfer': 'a' }, humanScore: 100, id: 'live-score-complete' },
  { answers: { 'demo-check': 'true', 'demo-concept': '用于解决当前问题', 'demo-transfer': 'a' }, humanScore: 67, id: 'live-score-partial' },
  { answers: { 'demo-check': 'true', 'demo-concept': '不知道', 'demo-transfer': 'c' }, humanScore: 0, id: 'live-score-weak' },
];

const clientConfig = readOpenAIClientConfig();
const completionConfig = readOpenAIChatCompletionConfig();
const client = getOpenAIClient(clientConfig);
const rows = [];

assertOpenAIConfigured();

async function runCase(id, category, task) {
  const startedAt = performance.now();
  try {
    const result = await task();
    rows.push({ category, durationMs: performance.now() - startedAt, id, success: true, ...result });
  } catch (error) {
    rows.push({
      category,
      durationMs: performance.now() - startedAt,
      error: error instanceof Error ? error.message : 'Unknown live evaluation error',
      id,
      success: false,
    });
  }
}

async function createStructuredCompletion(systemPrompt, userPrompt, normalize) {
  let usage = null;
  const value = await executeStructuredModel({
    generate: async (repairInstruction) => {
      const completion = await client.chat.completions.create({
        ...completionConfig,
        messages: [
          { content: systemPrompt, role: 'system' },
          { content: userPrompt, role: 'user' },
          ...(repairInstruction ? [{ content: repairInstruction, role: 'system' }] : []),
        ],
        // Keep evaluation generation limits aligned with the formal API routes. A lower
        // cap truncates reasoning-model JSON and measures the harness instead of the product.
        temperature: 0.3,
      });
      usage = completion.usage ?? usage;
      return completion.choices[0]?.message?.content ?? null;
    },
    normalize,
  });
  return { usage, value };
}

for (const item of PLAN_CASES) {
  await runCase(item.id, 'real_plan_generation', async () => {
    const input = { goal: item.goal, timeline: '6 周', weeklyHours: 5 };
    const knowledge = searchLearningKnowledge({ direction: item.direction, goal: item.goal });
    const userPrompt = [
      buildLearningPlanGenerationUserPrompt(input, createEmptyLearningMemory()),
      formatLearningKnowledgeContext(knowledge),
    ].join('\n\n');
    const { usage, value } = await createStructuredCompletion(
      LEARNING_PLAN_GENERATOR_PROMPT,
      userPrompt,
      normalizeLearningPlanDraft,
    );
    const actionableStageRate = value.stages.filter(
      (stage) => stage.studyActions.length > 0 && stage.objectives.length > 0,
    ).length / value.stages.length;
    return {
      details: { actionableStageRate, stageCount: value.stages.length, title: value.title },
      usage,
    };
  });
}

const evaluationPlan = normalizeLearningPlanDraft(createDemoLearningPlan({ goal: '评测成人学习阶段掌握情况' }));
if (!evaluationPlan) throw new Error('无法准备实时评分评测计划。');
const evaluationStage = evaluationPlan.stages[0];
const evaluationAssessment = createDemoAssessment(evaluationStage);

for (const item of SCORE_CASES) {
  await runCase(item.id, 'real_assessment_grading', async () => {
    const { usage, value } = await createStructuredCompletion(
      LEARNING_PLAN_EVALUATION_PROMPT,
      buildAssessmentEvaluationUserPrompt(
        evaluationPlan,
        evaluationStage,
        evaluationAssessment,
        item.answers,
      ),
      (candidate) => normalizeLearningPlanEvaluation(candidate, evaluationStage.objectives),
    );
    return {
      details: {
        absoluteError: Math.abs(value.overallScore * 100 - item.humanScore),
        automatedScore: Math.round(value.overallScore * 100),
        humanScore: item.humanScore,
        result: value.result,
      },
      usage,
    };
  });
}

const successfulRows = rows.filter((row) => row.success);
const latencyValues = rows.map((row) => row.durationMs).sort((left, right) => left - right);
const scoreRows = successfulRows.filter((row) => row.category === 'real_assessment_grading');
const metrics = {
  assessmentScoreMae: scoreRows.length
    ? scoreRows.reduce((sum, row) => sum + row.details.absoluteError, 0) / scoreRows.length
    : null,
  failureRate: rows.length ? (rows.length - successfulRows.length) / rows.length : 0,
  meanLatencyMs: rows.length ? rows.reduce((sum, row) => sum + row.durationMs, 0) / rows.length : 0,
  model: clientConfig.model,
  p95LatencyMs: latencyValues[Math.max(0, Math.ceil(latencyValues.length * 0.95) - 1)] ?? 0,
  planSchemaValidityRate: PLAN_CASES.length
    ? successfulRows.filter((row) => row.category === 'real_plan_generation').length / PLAN_CASES.length
    : 0,
  taskSuccessRate: rows.length ? successfulRows.length / rows.length : 0,
  totalCases: rows.length,
  totalCompletionTokens: successfulRows.reduce((sum, row) => sum + (row.usage?.completion_tokens ?? 0), 0),
  totalPromptTokens: successfulRows.reduce((sum, row) => sum + (row.usage?.prompt_tokens ?? 0), 0),
};

const generatedAt = new Date().toISOString();
const outputDirectory = path.resolve('evaluation-output');
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(
  path.join(outputDirectory, 'live-results.json'),
  `${JSON.stringify({ generatedAt, metrics, rows }, null, 2)}\n`,
  'utf8',
);

const report = buildLiveEvaluationReport({ generatedAt, metrics, rows });
mkdirSync(path.resolve('competition'), { recursive: true });
writeFileSync(path.resolve('competition/真实模型评测报告.md'), report, 'utf8');
console.info(JSON.stringify(metrics, null, 2));
