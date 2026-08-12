import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStudentHomeActions,
  buildStudentHomeTutorLinks,
  getStudentHomeFocus,
} from '../src/lib/studentHome.ts';
import { formatLearningPlanRoutingContext } from '../src/lib/chatSessions.ts';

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
      {
        description: '继续做应用题',
        estimatedMinutes: 90,
        id: 'stage-2',
        latestAssessment: null,
        latestAttempt: null,
        latestProgressNote: null,
        objectives: [
          { id: 'obj-2', required: true, title: '完成导数应用', type: 'application' },
        ],
        passedAt: null,
        passCriteria: {
          fatalMisconceptionsAllowed: 0,
          minimumObjectiveScore: 0.75,
          needsTransferQuestion: true,
          requiredObjectivesMustPass: true,
        },
        planId: 'plan-1',
        prerequisites: ['导数入门'],
        stageIndex: 1,
        status: 'locked',
        studyActions: ['完成变式题'],
        title: '导数应用',
      },
    ],
    ...overrides,
  };
}

function createStageRoutingText(stage = createPlan().stages[0]) {
  return formatLearningPlanRoutingContext({
    planId: stage.planId,
    planTitle: '高中数学冲刺',
    stageId: stage.id,
    stageIndex: stage.stageIndex,
    stageTitle: stage.title,
  });
}

test('getStudentHomeFocus prefers the current stage when a plan is active', () => {
  const focus = getStudentHomeFocus(
    createPlan(),
    createMemory({ currentLevel: '高一基础' }),
  );

  assert.equal(focus.badge, '第 1 阶段');
  assert.equal(focus.title, '导数入门');
  assert.match(focus.highlight, /0\/2/);
});

test('buildStudentHomeActions uses stage, weak point, and recent session data', () => {
  const actions = buildStudentHomeActions(
    createPlan(),
    createMemory({ weakPoints: ['导数符号理解'] }),
    [
      {
        id: 'session-1',
        isPinned: false,
        preview: '我们刚刚在看导数和切线。',
        title: '导数与切线',
        updatedAt: 1,
      },
    ],
  );

  assert.equal(actions[0].title, '继续 导数入门');
  assert.equal(actions[0].href, '/student/tutor/learn?launch=current-stage');
  assert.match(actions[0].description, /先观察切线怎么变化/);
  assert.equal(actions[1].title, '回看薄弱点：导数符号理解');
  assert.equal(
    actions[1].href,
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
  );
  assert.equal(actions[2].title, '延续最近学习记录');
  assert.equal(actions[2].href, '/student/tutor/learn?session=session-1');
});

test('student home falls back to recent goals when no plan exists yet', () => {
  const focus = getStudentHomeFocus(
    null,
    createMemory({
      currentLevel: '初二',
      recentGoals: ['一次函数专项突破'],
    }),
  );
  const actions = buildStudentHomeActions(
    null,
    createMemory({
      recentGoals: ['一次函数专项突破'],
    }),
    [],
  );

  assert.equal(focus.badge, '最近目标');
  assert.equal(focus.title, '一次函数专项突破');
  assert.equal(actions[0].title, '选知识点生成计划');
  assert.equal(actions[0].href, '/student');
  assert.equal(actions[2].title, '开始第一段学习记录');
});

test('student home keeps native study actions even when studio access is disabled', () => {
  const actions = buildStudentHomeActions(
    createPlan(),
    createMemory(),
    [],
  );

  assert.equal(actions[0].title, '继续 导数入门');
  assert.equal(actions[0].href, '/student/tutor/learn?launch=current-stage');
  assert.equal(actions[1].title, '沉淀第一份学习画像');
  assert.equal(actions[2].title, '开始第一段学习记录');
});

test('buildStudentHomeActions skips completed weak points and falls back to mastery', () => {
  const actions = buildStudentHomeActions(
    createPlan(),
    createMemory({
      masteredConcepts: ['看懂导数的几何意义'],
      weakPoints: ['导数符号理解'],
    }),
    [],
    {
      'review:导数符号理解': {
        itemKey: 'review:导数符号理解',
        status: 'completed',
        updatedAt: 10,
      },
    },
  );

  assert.equal(actions[1].title, '复盘已掌握：看懂导数的几何意义');
});

test('buildStudentHomeTutorLinks aligns home quick actions with tutor cards and related sessions', () => {
  const links = buildStudentHomeTutorLinks(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能说出切线和斜率的关系'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先把导数符号和切线斜率一一对应起来。'],
            stageId: 'stage-1',
            summary: '基础直觉已经有了，但符号理解还不稳。',
            weakPoints: ['导数符号理解'],
          },
        },
      ],
    }),
    createMemory({ masteredConcepts: ['看懂导数的几何意义'] }),
    [
      {
        id: 'session-1',
        isPinned: false,
        preview: '继续第 1 阶段导学：导数入门',
        routingText: createStageRoutingText(),
        title: '继续第 1 阶段导学：导数入门',
        updatedAt: 3,
      },
      {
        id: 'session-2',
        isPinned: false,
        preview: '专项补强：导数符号理解',
        title: '专项补强：导数符号理解',
        updatedAt: 2,
      },
      {
        id: 'session-3',
        isPinned: false,
        preview: '复盘目标：看懂导数的几何意义',
        title: '复盘目标：看懂导数的几何意义',
        updatedAt: 1,
      },
    ],
  );

  assert.equal(links.actionCards[0].title, '继续当前阶段');
  assert.equal(links.actionCards[1].title, '专项补强：导数符号理解');
  assert.equal(links.actionCards[2].title, '复盘目标：看懂导数的几何意义');
  assert.equal(links.relatedSessions[0].badge, '当前阶段');
  assert.equal(links.relatedSessions[1].badge, '当前卡点');
});

test('buildStudentHomeTutorLinks falls back to diagnose when no active plan exists', () => {
  const links = buildStudentHomeTutorLinks(
    null,
    createMemory({
      masteredConcepts: ['一次函数图像'],
      weakPoints: ['斜率与增减性'],
    }),
    [],
  );

  assert.equal(links.actionCards[0].title, '做一次起点诊断');
  assert.equal(links.actionCards[1].title, '专项补强：斜率与增减性');
  assert.equal(links.actionCards[2].title, '复盘目标：一次函数图像');
  assert.equal(links.relatedSessions.length, 0);
});

test('buildStudentHomeTutorLinks filters completed weak points from home quick actions', () => {
  const links = buildStudentHomeTutorLinks(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能说出切线和斜率的关系'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先把导数符号和切线斜率一一对应起来。'],
            stageId: 'stage-1',
            summary: '基础直觉已经有了，但符号理解还不稳。',
            weakPoints: ['导数符号理解'],
          },
        },
      ],
    }),
    createMemory({
      masteredConcepts: ['看懂导数的几何意义'],
      weakPoints: ['导数符号理解'],
    }),
    [],
    {
      'review:导数符号理解': {
        itemKey: 'review:导数符号理解',
        status: 'completed',
        updatedAt: 10,
      },
    },
  );

  assert.equal(links.actionCards[1].title, '复盘目标：看懂导数的几何意义');
});
