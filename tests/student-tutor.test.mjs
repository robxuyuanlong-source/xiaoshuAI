import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findStudentTutorRelevantSession,
  findStudentTutorRestoredSession,
  getStudentTutorRecommendedActions,
  getStudentTutorStageBadge,
  getStudentTutorWeakPoints,
} from '../src/lib/studentTutor.ts';
import {
  buildStudentTutorActionCards,
  buildStudentTutorRelatedSessionCards,
} from '../src/lib/studentTutorCards.ts';
import { formatLearningPlanRoutingContext } from '../src/lib/chatSessions.ts';

function createStage(overrides = {}) {
  return {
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
    studyActions: ['先观察切线怎么变化', '再解释导数为什么表示瞬时变化率'],
    title: '导数入门',
    ...overrides,
  };
}

function createStageRoutingText(stage = createStage()) {
  return formatLearningPlanRoutingContext({
    planId: stage.planId,
    planTitle: '高中数学冲刺',
    stageId: stage.id,
    stageIndex: stage.stageIndex,
    stageTitle: stage.title,
  });
}

test('getStudentTutorStageBadge reflects plan and stage status', () => {
  assert.equal(
    getStudentTutorStageBadge({ status: 'completed' }, createStage()),
    '已完成',
  );
  assert.equal(
    getStudentTutorStageBadge({ status: 'active' }, createStage({ status: 'in_progress' })),
    '学习中',
  );
  assert.equal(
    getStudentTutorStageBadge({ status: 'active' }, createStage({ status: 'available' })),
    '待开始',
  );
});

test('getStudentTutorWeakPoints prefers latest progress-note weak points', () => {
  const weakPoints = getStudentTutorWeakPoints(
    createStage({
      latestAttempt: {
        evaluation: {
          objectives: [
            { gaps: ['旧 gap'] },
          ],
        },
      },
      latestProgressNote: {
        weakPoints: ['导数符号和斜率对应', '图像和公式切换'],
      },
    }),
  );

  assert.deepEqual(weakPoints, ['导数符号和斜率对应', '图像和公式切换']);
});

test('getStudentTutorRecommendedActions falls back through attempt, note, and study actions', () => {
  const fromAttempt = getStudentTutorRecommendedActions(
    createStage({
      latestAttempt: {
        evaluation: {
          nextActions: ['先画图再解释导数符号'],
        },
      },
    }),
  );
  const fromNote = getStudentTutorRecommendedActions(
    createStage({
      latestProgressNote: {
        recommendedNextActions: ['先补一个最小例子'],
      },
    }),
  );
  const fromStudyActions = getStudentTutorRecommendedActions(createStage());

  assert.deepEqual(fromAttempt, ['先画图再解释导数符号']);
  assert.deepEqual(fromNote, ['先补一个最小例子']);
  assert.deepEqual(fromStudyActions, [
    '先观察切线怎么变化',
    '再解释导数为什么表示瞬时变化率',
  ]);
});

test('findStudentTutorRelevantSession prefers matching current-stage kickoff sessions', () => {
  const matched = findStudentTutorRelevantSession(
    [
      {
        id: 'session-1',
        isPinned: false,
        preview: '我们刚刚在看导数和切线。',
        routingText: createStageRoutingText(),
        title: '继续第 1 阶段导学：导数入门',
        updatedAt: 2,
      },
      {
        id: 'session-2',
        isPinned: false,
        preview: '别的内容',
        title: '概率分布观察台',
        updatedAt: 1,
      },
    ],
    {
      currentStage: createStage(),
      launchAction: 'current-stage',
      topic: null,
    },
  );

  assert.equal(matched?.id, 'session-1');
});

test('findStudentTutorRelevantSession can match hidden kickoff routing text', () => {
  const matched = findStudentTutorRelevantSession(
    [
      {
        id: 'session-1',
        isPinned: false,
        preview: '这一步是在用割线逼近切线。',
        routingText: `${createStageRoutingText()} 为什么斜率会变成瞬时变化率？`,
        title: '为什么斜率会变成瞬时变化率？',
        updatedAt: 2,
      },
    ],
    {
      currentStage: createStage(),
      launchAction: 'current-stage',
      topic: null,
    },
  );

  assert.equal(matched?.id, 'session-1');
});

test('findStudentTutorRelevantSession does not reuse legacy sessions from another plan', () => {
  const matched = findStudentTutorRelevantSession(
    [
      {
        id: 'legacy-session',
        isPinned: false,
        preview: '旧计划的导学记录',
        routingText: '继续第 1 阶段导学：导数入门',
        title: '导数旧计划导学',
        updatedAt: 2,
      },
    ],
    {
      currentStage: createStage(),
      launchAction: 'current-stage',
      topic: null,
    },
  );

  assert.equal(matched, null);
});

test('findStudentTutorRestoredSession restores launch matches and honors explicit sessions', () => {
  const summaries = [
    {
      id: 'session-stage',
      isPinned: false,
      preview: '阶段导学记录',
      routingText: createStageRoutingText(),
      title: '导数追问',
      updatedAt: 2,
    },
    {
      id: 'session-requested',
      isPinned: false,
      preview: '指定记录',
      title: '用户指定的记录',
      updatedAt: 1,
    },
  ];

  assert.equal(
    findStudentTutorRestoredSession(summaries, {
      currentStage: createStage(),
      launchAction: 'current-stage',
      requestedSessionId: null,
      topic: null,
    })?.id,
    'session-stage',
  );
  assert.equal(
    findStudentTutorRestoredSession(summaries, {
      currentStage: createStage(),
      launchAction: 'current-stage',
      requestedSessionId: 'session-requested',
      topic: null,
    })?.id,
    'session-requested',
  );
});

test('findStudentTutorRelevantSession matches weak-point and review topics by content', () => {
  const summaries = [
    {
      id: 'session-1',
      isPinned: false,
      preview: '专项补强：导数符号理解',
      title: '专项补强：导数符号理解',
      updatedAt: 2,
    },
    {
      id: 'session-2',
      isPinned: false,
      preview: '复盘目标：看懂导数的几何意义',
      title: '复盘目标：看懂导数的几何意义',
      updatedAt: 1,
    },
  ];

  assert.equal(
    findStudentTutorRelevantSession(summaries, {
      currentStage: createStage(),
      launchAction: 'weak-point',
      topic: '导数符号理解',
    })?.id,
    'session-1',
  );
  assert.equal(
    findStudentTutorRelevantSession(summaries, {
      currentStage: createStage(),
      launchAction: 'review-goal',
      topic: '看懂导数的几何意义',
    })?.id,
    'session-2',
  );
});

test('buildStudentTutorActionCards combines stage, weak-point, review, and resume entries', () => {
  const cards = buildStudentTutorActionCards(
    createStage({
      latestProgressNote: {
        recommendedNextActions: ['先把导数符号和切线斜率一一对应起来。'],
        weakPoints: ['导数符号理解'],
      },
    }),
    [
      {
        id: 'session-1',
        isPinned: false,
        preview: '继续导数学习',
        routingText: createStageRoutingText(),
        title: '继续第 1 阶段导学：导数入门',
        updatedAt: 2,
      },
    ],
  );

  assert.equal(cards[0].title, '继续当前阶段');
  assert.equal(cards[0].href, '/student/tutor/learn?session=session-1');
  assert.match(cards[0].description, /导数符号和切线斜率/);
  assert.equal(cards[1].title, '专项补强：导数符号理解');
  assert.equal(
    cards[1].href,
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
  );
  assert.equal(cards[2].title, '复盘目标：看懂导数的几何意义');
  assert.equal(cards[3].title, '恢复最近记录');
});

test('buildStudentTutorActionCards skips the excluded restored session', () => {
  const cards = buildStudentTutorActionCards(
    createStage(),
    [
      {
        id: 'session-current',
        isPinned: false,
        preview: '当前会话',
        routingText: createStageRoutingText(),
        title: '继续第 1 阶段导学：导数入门',
        updatedAt: 3,
      },
      {
        id: 'session-older',
        isPinned: false,
        preview: '更早一次导数复盘',
        title: '复盘目标：看懂导数的几何意义',
        updatedAt: 2,
      },
    ],
    {
      excludedSessionId: 'session-current',
    },
  );

  assert.equal(cards[cards.length - 1].href, '/student/tutor/learn?session=session-older');
});

test('buildStudentTutorActionCards falls back to a diagnose entry when no stage exists', () => {
  const cards = buildStudentTutorActionCards(null, []);

  assert.deepEqual(cards, [
    {
      description: '先用 3 个由浅入深的小问题判断当前最适合从哪里开始。',
      href: '/student/tutor/learn?launch=diagnose',
      id: 'diagnose',
      title: '做一次起点诊断',
    },
  ]);
});

test('buildStudentTutorRelatedSessionCards prioritizes stage, weak-point, and goal matches', () => {
  const cards = buildStudentTutorRelatedSessionCards(
    [
      {
        id: 'session-current',
        isPinned: false,
        preview: '当前会话',
        routingText: createStageRoutingText(),
        title: '继续第 1 阶段导学：导数入门',
        updatedAt: 5,
      },
      {
        id: 'session-stage',
        isPinned: false,
        preview: '我们继续在看导数入门的切线直觉。',
        routingText: createStageRoutingText(),
        title: '开始第 1 阶段导学：导数入门',
        updatedAt: 4,
      },
      {
        id: 'session-weak',
        isPinned: false,
        preview: '专项补强：导数符号理解',
        title: '专项补强：导数符号理解',
        updatedAt: 3,
      },
      {
        id: 'session-goal',
        isPinned: false,
        preview: '复盘目标：看懂导数的几何意义',
        title: '复盘目标：看懂导数的几何意义',
        updatedAt: 2,
      },
      {
        id: 'session-recent',
        isPinned: false,
        preview: '普通最近记录',
        title: '今天的练习回顾',
        updatedAt: 1,
      },
    ],
    {
      currentStage: createStage({
        latestProgressNote: {
          weakPoints: ['导数符号理解'],
        },
      }),
      excludedSessionId: 'session-current',
      launchAction: 'review-goal',
      topic: '看懂导数的几何意义',
    },
  );

  assert.equal(cards[0].id, 'session-stage');
  assert.equal(cards[0].badge, '当前阶段');
  assert.equal(cards[1].id, 'session-goal');
  assert.equal(cards[1].badge, '复盘目标');
  assert.equal(cards[2].id, 'session-weak');
  assert.equal(cards[2].badge, '当前卡点');
  assert.equal(cards[3].badge, '最近记录');
});
