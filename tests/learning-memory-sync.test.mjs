import assert from 'node:assert/strict';
import test from 'node:test';

import { createEmptyLearningMemory } from '../src/lib/learningMemory.ts';
import {
  mergeLearningMemoryFromAssessment,
  mergeLearningMemoryFromProgressNote,
  mergeLearningMemoryFromStageAdvance,
} from '../src/lib/learningMemorySync.ts';

function createPlan() {
  return {
    createdAt: 1,
    currentStageIndex: 0,
    goal: '系统掌握导数与切线',
    id: 'plan-1',
    sourceMaterialSummary: null,
    stages: [],
    status: 'active',
    title: '导数学习计划',
    updatedAt: 1,
    userId: 'user-1',
  };
}

function createStage(overrides = {}) {
  return {
    description: '理解导数的几何意义。',
    estimatedMinutes: 60,
    id: 'stage-1',
    latestAssessment: null,
    latestAttempt: null,
    latestProgressNote: null,
    objectives: [
      {
        id: 'objective-1',
        required: true,
        title: '理解导数的几何意义',
        type: 'concept',
      },
      {
        id: 'objective-2',
        required: true,
        title: '判断切线斜率的符号',
        type: 'application',
      },
    ],
    passedAt: null,
    passCriteria: {
      fatalMisconceptionsAllowed: 0,
      minimumObjectiveScore: 0.75,
      needsTransferQuestion: true,
      requiredObjectivesMustPass: true,
    },
    planId: 'plan-1',
    prerequisites: [],
    stageIndex: 0,
    status: 'in_progress',
    studyActions: [],
    title: '导数入门',
    ...overrides,
  };
}

test('mergeLearningMemoryFromProgressNote merges weak points into long-term memory', () => {
  const memory = {
    ...createEmptyLearningMemory(),
    masteredConcepts: ['函数图像'],
    recentGoals: ['旧目标'],
  };
  const plan = createPlan();
  const note = {
    createdAt: 2,
    evidence: ['能描述切线变化'],
    id: 'note-1',
    planId: plan.id,
    recommendedNextActions: ['补一个最小反例'],
    stageId: 'stage-1',
    summary: '切线斜率符号还不稳。',
    weakPoints: ['判断切线斜率的符号', '函数图像'],
  };

  const nextMemory = mergeLearningMemoryFromProgressNote(memory, plan, note);

  assert.deepEqual(nextMemory.weakPoints, ['判断切线斜率的符号', '函数图像']);
  assert.deepEqual(nextMemory.masteredConcepts, []);
  assert.deepEqual(nextMemory.recentGoals, ['系统掌握导数与切线', '旧目标']);
});

test('mergeLearningMemoryFromAssessment records failed gaps as weak points', () => {
  const memory = createEmptyLearningMemory();
  const plan = createPlan();
  const stage = createStage();
  const attempt = {
    assessmentId: 'assessment-1',
    createdAt: 3,
    evaluation: {
      fatalMisconceptions: [],
      nextActions: ['先用图像判断斜率正负'],
      objectives: [
        {
          evidence: ['会复述定义'],
          gaps: ['判断切线斜率的符号'],
          objectiveId: 'objective-2',
          score: 0.45,
          status: 'fail',
          title: '判断切线斜率的符号',
        },
      ],
      overallScore: 0.45,
      result: 'fail',
      summary: '切线斜率符号仍不稳定。',
    },
    id: 'attempt-1',
    planId: plan.id,
    result: 'fail',
    stageId: stage.id,
    userAnswers: {},
  };

  const nextMemory = mergeLearningMemoryFromAssessment(memory, plan, stage, attempt);

  assert.deepEqual(nextMemory.weakPoints, ['判断切线斜率的符号']);
  assert.deepEqual(nextMemory.masteredConcepts, []);
  assert.deepEqual(nextMemory.recentGoals, ['系统掌握导数与切线']);
});

test('mergeLearningMemoryFromAssessment promotes passed objectives and clears resolved weak points', () => {
  const memory = {
    ...createEmptyLearningMemory(),
    weakPoints: ['判断切线斜率的符号', '导数定义'],
  };
  const plan = createPlan();
  const stage = createStage({
    latestProgressNote: {
      createdAt: 2,
      evidence: ['最近一次导学里还卡在符号判断'],
      id: 'note-1',
      planId: plan.id,
      recommendedNextActions: ['先看图像'],
      stageId: 'stage-1',
      summary: '切线斜率符号还不稳。',
      weakPoints: ['判断切线斜率的符号'],
    },
  });
  const attempt = {
    assessmentId: 'assessment-1',
    createdAt: 3,
    evaluation: {
      fatalMisconceptions: [],
      nextActions: ['进入下一阶段'],
      objectives: [
        {
          evidence: ['能解释导数的几何意义'],
          gaps: [],
          objectiveId: 'objective-1',
          score: 0.92,
          status: 'pass',
          title: '理解导数的几何意义',
        },
        {
          evidence: ['能稳定判断切线斜率符号'],
          gaps: [],
          objectiveId: 'objective-2',
          score: 0.88,
          status: 'pass',
          title: '判断切线斜率的符号',
        },
      ],
      overallScore: 0.9,
      result: 'pass',
      summary: '当前阶段已通过。',
    },
    id: 'attempt-1',
    planId: plan.id,
    result: 'pass',
    stageId: stage.id,
    userAnswers: {},
  };

  const nextMemory = mergeLearningMemoryFromAssessment(memory, plan, stage, attempt);

  assert.deepEqual(nextMemory.masteredConcepts, [
    '理解导数的几何意义',
    '判断切线斜率的符号',
  ]);
  assert.deepEqual(nextMemory.weakPoints, ['导数定义']);
  assert.deepEqual(nextMemory.recentGoals, ['系统掌握导数与切线']);
});

test('mergeLearningMemoryFromStageAdvance keeps stage completion aligned with long-term memory', () => {
  const memory = {
    ...createEmptyLearningMemory(),
    weakPoints: ['判断切线斜率的符号'],
  };
  const plan = createPlan();
  const stage = createStage({
    latestProgressNote: {
      createdAt: 2,
      evidence: ['阶段反馈'],
      id: 'note-1',
      planId: plan.id,
      recommendedNextActions: [],
      stageId: 'stage-1',
      summary: '符号判断不稳。',
      weakPoints: ['判断切线斜率的符号'],
    },
    status: 'passed',
  });

  const nextMemory = mergeLearningMemoryFromStageAdvance(memory, plan, stage);

  assert.deepEqual(nextMemory.masteredConcepts, [
    '理解导数的几何意义',
    '判断切线斜率的符号',
  ]);
  assert.deepEqual(nextMemory.weakPoints, []);
  assert.deepEqual(nextMemory.recentGoals, ['系统掌握导数与切线']);
});
