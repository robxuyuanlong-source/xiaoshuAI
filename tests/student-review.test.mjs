import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyStudentReviewItemStates,
  buildStudentReviewActionSteps,
  buildStudentReviewChecklist,
  buildStudentReviewPlan,
} from '../src/lib/studentPortal.ts';

function createMemory(overrides = {}) {
  return {
    version: 1,
    updatedAt: 0,
    currentLevel: null,
    preferredStyles: [],
    masteredConcepts: [],
    weakPoints: [],
    recentGoals: [],
    ...overrides,
  };
}

function createPlan(overrides = {}) {
  return {
    createdAt: 0,
    currentStageIndex: 0,
    goal: '提升数学能力',
    id: 'plan-1',
    sourceMaterialSummary: null,
    status: 'active',
    title: '高中数学冲刺',
    updatedAt: 0,
    userId: 'user-1',
    stages: [
      {
        description: '理解导数与切线的关系',
        estimatedMinutes: 90,
        id: 'stage-1',
        latestAssessment: null,
        latestAttempt: null,
        latestProgressNote: null,
        objectives: [
          { id: 'obj-1', required: true, title: '看懂导数的几何意义', type: 'concept' },
        ],
        passedAt: null,
        passCriteria: {
          fatalMisconceptionsAllowed: 0,
          minimumObjectiveScore: 0.75,
          needsTransferQuestion: true,
          requiredObjectivesMustPass: true,
        },
        planId: 'plan-1',
        prerequisites: ['一次函数'],
        stageIndex: 0,
        status: 'in_progress',
        studyActions: ['先观察切线怎么变化'],
        title: '导数入门',
      },
    ],
    ...overrides,
  };
}

test('buildStudentReviewChecklist prioritizes assessment gaps and removes duplicates', () => {
  const checklist = buildStudentReviewChecklist(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestAttempt: {
            assessmentId: 'assessment-1',
            createdAt: 2,
            evaluation: {
              fatalMisconceptions: [],
              nextActions: ['先补导数符号理解'],
              objectives: [
                {
                  evidence: ['能说出切线与斜率的关系'],
                  gaps: ['导数符号理解'],
                  objectiveId: 'obj-1',
                  score: 0.3,
                  status: 'fail',
                  title: '看懂导数的几何意义',
                },
              ],
              overallScore: 0.3,
              result: 'fail',
              summary: '还需要继续补强。',
            },
            id: 'attempt-1',
            planId: 'plan-1',
            result: 'fail',
            stageId: 'stage-1',
            userAnswers: {},
          },
          latestProgressNote: {
            createdAt: 3,
            evidence: ['能画出切线'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['继续把图像与符号一一对应起来。'],
            stageId: 'stage-1',
            summary: '符号和图像之间还没完全连起来。',
            weakPoints: ['导数符号理解', '图像与符号对应'],
          },
        },
      ],
    }),
    createMemory({ weakPoints: ['导数符号理解', '极限直觉'] }),
    [
      {
        id: 'session-1',
        isPinned: false,
        preview: '专项补强：导数符号理解',
        title: '专项补强：导数符号理解',
        updatedAt: 1,
      },
    ],
  );

  assert.equal(checklist[0].priority, 'high');
  assert.equal(checklist[0].reviewSchedule, '今天回看');
  assert.equal(checklist[0].source, 'assessment');
  assert.equal(checklist[0].causeTag, '符号混淆');
  assert.equal(checklist[0].title, '复习：看懂导数的几何意义');
  assert.match(checklist[0].detail, /专项补强：导数符号理解/);
  assert.equal(checklist[1].reviewSchedule, '3 天内复盘');
  assert.equal(checklist[1].causeTag, '符号混淆');
  assert.equal(checklist[1].title, '阶段复习：图像与符号对应');
  assert.equal(checklist[2].reviewSchedule, '本周回看');
  assert.equal(checklist[2].causeTag, '定义不清');
  assert.equal(checklist[2].title, '长期薄弱点：极限直觉');
  assert.equal(checklist.length, 3);
});

test('buildStudentReviewChecklist returns empty list when there is nothing to review', () => {
  const checklist = buildStudentReviewChecklist(
    createPlan(),
    createMemory(),
    [],
  );

  assert.deepEqual(checklist, []);
});

test('applyStudentReviewItemStates marks completed review items from persisted state', () => {
  const checklist = applyStudentReviewItemStates(
    [
      {
        actionLabel: '去补这个卡点',
        causeTag: '符号混淆',
        detail: 'detail-1',
        href: '/student/tutor/learn?launch=weak-point&topic=a',
        id: 'item-1',
        itemKey: 'review:a',
        priority: 'high',
        reviewSchedule: '今天回看',
        source: 'assessment',
        status: 'active',
        statusUpdatedAt: null,
        title: '复习：导数符号理解',
      },
    ],
    {
      'review:a': {
        itemKey: 'review:a',
        status: 'completed',
        updatedAt: 10,
      },
    },
  );

  assert.equal(checklist[0].status, 'completed');
  assert.equal(checklist[0].statusUpdatedAt, 10);
});

test('buildStudentReviewPlan groups checklist items into today, near-term, and weekly blocks', () => {
  const reviewPlan = buildStudentReviewPlan([
    {
      actionLabel: '去补这个卡点',
      causeTag: '符号混淆',
      detail: 'detail-1',
      href: '/student/tutor/learn?launch=weak-point&topic=a',
      id: 'item-1',
      itemKey: 'review:a',
      priority: 'high',
      reviewSchedule: '今天回看',
      source: 'assessment',
      status: 'active',
      statusUpdatedAt: null,
      title: '复习：导数符号理解',
    },
    {
      actionLabel: '按反馈复习',
      causeTag: '定义不清',
      detail: 'detail-2',
      href: '/student/tutor/learn?launch=weak-point&topic=b',
      id: 'item-2',
      itemKey: 'review:b',
      priority: 'medium',
      reviewSchedule: '24 小时内',
      source: 'assessment',
      status: 'active',
      statusUpdatedAt: null,
      title: '复习：极限定义',
    },
    {
      actionLabel: '回看薄弱点',
      causeTag: '需要回忆',
      detail: 'detail-3',
      href: '/student/tutor/learn?launch=weak-point&topic=c',
      id: 'item-3',
      itemKey: 'review:c',
      priority: 'low',
      reviewSchedule: '本周回看',
      source: 'memory',
      status: 'active',
      statusUpdatedAt: null,
      title: '长期薄弱点：概率直觉',
    },
  ]);

  assert.equal(reviewPlan.length, 3);
  assert.equal(reviewPlan[0].title, '今日复习块');
  assert.equal(reviewPlan[0].estimatedMinutes, 15);
  assert.equal(reviewPlan[1].title, '接下来 3 天');
  assert.equal(reviewPlan[1].estimatedMinutes, 10);
  assert.equal(reviewPlan[2].title, '本周回看');
  assert.equal(reviewPlan[2].items[0].title, '长期薄弱点：概率直觉');
});

test('buildStudentReviewActionSteps creates a short execution path from checklist and plan state', () => {
  const reviewActionSteps = buildStudentReviewActionSteps(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestAssessment: {
            answerKey: {},
            createdAt: 1,
            id: 'assessment-1',
            planId: 'plan-1',
            questions: [],
            rubric: [],
            stageId: 'stage-1',
            version: 1,
          },
          latestAttempt: {
            assessmentId: 'assessment-1',
            createdAt: 2,
            evaluation: {
              fatalMisconceptions: [],
              nextActions: [],
              objectives: [],
              overallScore: 0.4,
              result: 'review',
              summary: '还要再补一轮。',
            },
            id: 'attempt-1',
            planId: 'plan-1',
            result: 'review',
            stageId: 'stage-1',
            userAnswers: {},
          },
        },
      ],
    }),
    [
      {
        actionLabel: '去补这个卡点',
        causeTag: '符号混淆',
        detail: '先补导数符号理解。',
        href: '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
        id: 'item-1',
        itemKey: 'review:导数符号理解',
        priority: 'high',
        reviewSchedule: '今天回看',
        source: 'assessment',
        status: 'active',
        statusUpdatedAt: null,
        title: '复习：导数符号理解',
      },
      {
        actionLabel: '按反馈复习',
        causeTag: '定义不清',
        detail: '再补极限定义。',
        href: '/student/tutor/learn?launch=weak-point&topic=%E6%9E%81%E9%99%90%E5%AE%9A%E4%B9%89',
        id: 'item-2',
        itemKey: 'review:极限定义',
        priority: 'medium',
        reviewSchedule: '24 小时内',
        source: 'progress',
        status: 'active',
        statusUpdatedAt: null,
        title: '阶段复习：极限定义',
      },
    ],
  );

  assert.equal(reviewActionSteps.length, 3);
  assert.equal(reviewActionSteps[0].title, '先补：导数符号理解');
  assert.equal(
    reviewActionSteps[0].href,
    '/student/practice?focus=recovery&source=report&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
  );
  assert.equal(reviewActionSteps[1].title, '再巩固：极限定义');
  assert.equal(
    reviewActionSteps[1].href,
    '/student/practice?focus=daily&source=review-plan&topic=%E6%9E%81%E9%99%90%E5%AE%9A%E4%B9%89',
  );
  assert.equal(reviewActionSteps[2].title, '最后回到阶段测评');
  assert.equal(reviewActionSteps[2].href, '/student/practice?focus=assessment&source=report');
});
