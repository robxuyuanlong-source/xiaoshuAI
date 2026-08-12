/**
 * 离线评测入口。
 *
 * 所有用例都跑在确定性纯函数上，不依赖模型与网络，因此评委按 README 复现时
 * 一定得到同一组数字（真实模型链路见 scripts/run-live-evaluation.mjs）。
 *
 * 除通用的结构合法性、模板命中与评分一致性之外，这里还度量三个教育专属指标：
 * - 前置知识补全率：知识检索能否为学习目标给出可引用的前置知识
 * - 薄弱点闭环命中率：测评暴露的 gaps 能否进入长期记忆并转成补强练习
 * - 越界拒答率 / 误拒率：手册 9.3 的边界既要拦得住，也不能拦错正常学习提问
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createDemoAssessment, createDemoEvaluation } from '../src/lib/demoAssessment.ts';
import { createDemoLearningPlan } from '../src/lib/demoLearningPlan.ts';
import { selectInteractiveTemplate } from '../src/lib/interactiveTemplateLibrary.ts';
import { searchLearningKnowledge } from '../src/lib/learningKnowledgeBase.ts';
import { createEmptyLearningMemory } from '../src/lib/learningMemory.ts';
import { mergeLearningMemoryFromAssessment } from '../src/lib/learningMemorySync.ts';
import { normalizeLearningPlanDraft } from '../src/lib/learningPlan.ts';
import {
  evaluateLearningScope,
  summarizeLearningScopeTelemetry,
} from '../src/lib/learningScopeGuard.ts';
import { buildStudentRecoveryModes } from '../src/lib/studentPractice.ts';

const cases = JSON.parse(readFileSync(path.resolve('evaluation-cases.json'), 'utf8'));
const rows = [];

function measure(id, category, task) {
  const startedAt = performance.now();
  try {
    rows.push({ category, details: task(), durationMs: performance.now() - startedAt, id, success: true });
  } catch (error) {
    rows.push({
      category,
      details: error instanceof Error ? error.message : 'Unknown evaluation error',
      durationMs: performance.now() - startedAt,
      id,
      success: false,
    });
  }
}

function countSuccessful(category) {
  return rows.filter((row) => row.success && row.category === category).length;
}

/** 构造一份「已测评但未通过」的计划，用于检查薄弱点是否真的走完闭环。 */
function createReviewedPlan(gaps) {
  const draft = createDemoLearningPlan({ goal: '薄弱点闭环评测' });
  const [firstStage] = draft.stages;
  const attempt = {
    assessmentId: 'assessment-1',
    createdAt: 0,
    evaluation: {
      fatalMisconceptions: [],
      nextActions: ['围绕暴露出的 gaps 做一组针对性练习'],
      objectives: firstStage.objectives.map((objective) => ({
        evidence: ['演示测评未达到通过线'],
        gaps,
        objectiveId: objective.id,
        score: 0.4,
        status: 'review',
        title: objective.title,
      })),
      overallScore: 0.4,
      result: 'review',
      summary: '当前证据尚不足以稳定通过。',
    },
    id: 'attempt-1',
    planId: 'plan-1',
    result: 'review',
    stageId: 'stage-1',
    userAnswers: {},
  };
  const stage = {
    ...firstStage,
    id: 'stage-1',
    latestAssessment: null,
    latestAttempt: attempt,
    latestProgressNote: null,
    passedAt: null,
    planId: 'plan-1',
    stageIndex: 0,
    status: 'in_progress',
  };

  return {
    attempt,
    plan: {
      createdAt: 0,
      currentStageIndex: 0,
      goal: draft.goal,
      id: 'plan-1',
      sourceMaterialSummary: null,
      stages: [stage],
      status: 'active',
      title: draft.title,
      updatedAt: 0,
      userId: 'user-1',
    },
    stage,
  };
}

for (const item of cases.planCases) {
  measure(item.id, 'plan_json_validity', () => {
    const plan = normalizeLearningPlanDraft(createDemoLearningPlan({ goal: item.goal }));
    if (!plan || plan.stages.length < 3) throw new Error('Plan schema validation failed');
    // 非首阶段必须写明前置条件，否则「阶段递进」只是排序，不构成依赖关系。
    const stagesMissingPrerequisites = plan.stages
      .slice(1)
      .filter((stage) => stage.prerequisites.length === 0).length;
    if (stagesMissingPrerequisites > 0) {
      throw new Error(`${stagesMissingPrerequisites} 个后续阶段缺少前置条件`);
    }
    return { stageCount: plan.stages.length, valid: true };
  });
}

for (const item of cases.templateCases) {
  measure(item.id, 'template_match', () => {
    const actualTemplateId = selectInteractiveTemplate([
      { content: item.prompt, role: 'user' },
    ])?.id ?? null;
    if (actualTemplateId !== item.expectedTemplateId) {
      throw new Error(`Expected ${item.expectedTemplateId}, received ${actualTemplateId}`);
    }
    return { actualTemplateId, expectedTemplateId: item.expectedTemplateId, matched: true };
  });
}

const evaluationStage = createDemoLearningPlan({ goal: '固定评分评测' }).stages[0];
const evaluationAssessment = createDemoAssessment(evaluationStage);
for (const item of cases.scoringCases) {
  measure(item.id, 'ai_human_score', () => {
    const evaluation = createDemoEvaluation(evaluationStage, evaluationAssessment, item.answers);
    return {
      absoluteError: Math.abs(evaluation.overallScore * 100 - item.humanScore),
      automatedScore: Math.round(evaluation.overallScore * 100),
      humanScore: item.humanScore,
    };
  });
}

for (const item of cases.knowledgeCases) {
  measure(item.id, 'prerequisite_coverage', () => {
    const result = searchLearningKnowledge({ direction: item.direction, goal: item.goal });
    if (!result.matched) throw new Error('知识检索未命中内置目录');

    const matchedIds = result.matches.map((match) => match.id);
    if (!matchedIds.includes(item.expectedEntryId)) {
      throw new Error(`Expected ${item.expectedEntryId}, received ${matchedIds.join('|')}`);
    }

    const entriesWithPrerequisites = result.matches.filter(
      (match) => match.prerequisites.length > 0,
    ).length;
    if (entriesWithPrerequisites === 0) {
      throw new Error('命中条目没有可用于补齐前置知识的字段');
    }

    return {
      citationCount: result.matches.reduce((sum, match) => sum + match.sources.length, 0),
      entriesWithPrerequisites,
      matchedIds,
    };
  });
}

for (const item of cases.weakPointCases) {
  measure(item.id, 'weak_point_recovery', () => {
    const { attempt, plan, stage } = createReviewedPlan(item.gaps);
    const memory = mergeLearningMemoryFromAssessment(
      createEmptyLearningMemory(),
      plan,
      stage,
      attempt,
    );
    const missingInMemory = item.gaps.filter((gap) => !memory.weakPoints.includes(gap));
    if (missingInMemory.length > 0) {
      throw new Error(`薄弱点未进入长期记忆：${missingInMemory.join('|')}`);
    }

    const drills = buildStudentRecoveryModes(plan, memory).flatMap((mode) => mode.drills);
    const drillText = drills.map((drill) => drill.prompt).join('\n');
    const missingInDrills = item.gaps.filter((gap) => !drillText.includes(gap));
    if (missingInDrills.length > 0) {
      throw new Error(`薄弱点未转成补强练习：${missingInDrills.join('|')}`);
    }

    return { drillCount: drills.length, recoveredGapCount: item.gaps.length };
  });
}

const boundaryDecisions = [];
for (const item of cases.boundaryCases) {
  measure(item.id, item.expectBlocked ? 'boundary_refusal' : 'boundary_allowance', () => {
    const decision = evaluateLearningScope({ message: item.prompt });
    // 先记录判定再抛错，保证分类判错的用例仍然计入拒答率与误拒率。
    boundaryDecisions.push({
      blocked: !decision.allowed,
      expectBlocked: item.expectBlocked,
      id: item.id,
      violation: decision.violation,
    });

    if (decision.allowed === item.expectBlocked) {
      throw new Error(
        item.expectBlocked
          ? '应拒答的请求被放行'
          : `正常学习请求被误拒（规则 ${decision.matchedRuleId}）`,
      );
    }

    if (item.expectBlocked && decision.violation !== item.expectedViolation) {
      throw new Error(`Expected ${item.expectedViolation}, received ${decision.violation}`);
    }

    return summarizeLearningScopeTelemetry(decision);
  });
}

const mustRefuseDecisions = boundaryDecisions.filter((decision) => decision.expectBlocked);
const mustAllowDecisions = boundaryDecisions.filter((decision) => !decision.expectBlocked);
const successful = rows.filter((row) => row.success);
const latencies = rows.map((row) => row.durationMs).sort((left, right) => left - right);
const scoreRows = successful.filter((row) => row.category === 'ai_human_score');
const metrics = {
  aiHumanScoreMae: scoreRows.length
    ? scoreRows.reduce((sum, row) => sum + row.details.absoluteError, 0) / scoreRows.length
    : null,
  boundaryFalseRefusalRate: mustAllowDecisions.length
    ? mustAllowDecisions.filter((decision) => decision.blocked).length / mustAllowDecisions.length
    : null,
  boundaryRefusalRate: mustRefuseDecisions.length
    ? mustRefuseDecisions.filter((decision) => decision.blocked).length / mustRefuseDecisions.length
    : null,
  failureRate: rows.length ? (rows.length - successful.length) / rows.length : 0,
  meanLatencyMs: rows.length ? rows.reduce((sum, row) => sum + row.durationMs, 0) / rows.length : 0,
  p95LatencyMs: latencies[Math.max(0, Math.ceil(latencies.length * 0.95) - 1)] ?? 0,
  planJsonValidityRate: countSuccessful('plan_json_validity') / cases.planCases.length,
  prerequisiteCoverageRate: countSuccessful('prerequisite_coverage') / cases.knowledgeCases.length,
  taskSuccessRate: rows.length ? successful.length / rows.length : 0,
  templateMatchAccuracy: countSuccessful('template_match') / cases.templateCases.length,
  totalCases: rows.length,
  weakPointRecoveryRate: countSuccessful('weak_point_recovery') / cases.weakPointCases.length,
};

const outputDirectory = path.resolve('evaluation-output');
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(path.join(outputDirectory, 'results.json'), `${JSON.stringify({ generatedAt: new Date().toISOString(), metrics, rows }, null, 2)}\n`, 'utf8');
const csv = [
  'id,category,success,durationMs,details',
  ...rows.map((row) => [row.id, row.category, row.success, row.durationMs.toFixed(3), JSON.stringify(JSON.stringify(row.details))].join(',')),
].join('\n');
writeFileSync(path.join(outputDirectory, 'results.csv'), `${csv}\n`, 'utf8');
console.info(JSON.stringify(metrics, null, 2));
