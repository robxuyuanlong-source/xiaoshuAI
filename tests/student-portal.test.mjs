import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStudentPracticeHref,
  buildStudentExerciseModes,
  buildStudentPracticeTutorLinks,
  buildStudentPracticeTasks,
  buildStudentReportHighlights,
  buildStudentReportMetrics,
  buildStudentReportTutorLinks,
  findStudentPracticeModeByTopic,
  getStudentPracticeExerciseTutorHref,
  getStudentPracticeFocusNote,
  getStudentPracticeHighlightedWeakPoint,
  getStudentPracticeModePriorityHint,
  getStudentPracticePreferredExerciseMode,
  getStudentPracticePreferredRecoveryMode,
  getStudentPracticeRecoveryTutorHref,
  normalizeStudentPracticeFocus,
} from '../src/lib/studentPortal.ts';
import { buildStudentRecoveryModes } from '../src/lib/studentPractice.ts';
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

test('buildStudentPracticeTasks returns assessment-oriented tasks when assessment exists', () => {
  const plan = createPlan({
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
      },
    ],
  });
  const tasks = buildStudentPracticeTasks(plan, createMemory());

  assert.equal(tasks[0].title, '完成 导数入门 测评');
  assert.equal(tasks[0].href, '/student/practice');
  assert.equal(tasks[1].title, '回看阶段目标');
  assert.equal(tasks[1].href, '/student/tasks');
});

test('buildStudentPracticeTasks points plan creation back to student home when no plan exists', () => {
  const tasks = buildStudentPracticeTasks(
    null,
    createMemory({ recentGoals: ['一次函数专项突破'] }),
  );

  assert.equal(tasks[0].title, '先选知识点生成计划');
  assert.equal(tasks[0].href, '/student');
  assert.equal(tasks[1].href, '/student/tutor/learn?launch=diagnose');
});

test('buildStudentPracticeTasks uses latest progress notes before generic stage actions', () => {
  const plan = createPlan({
    stages: [
      {
        ...createPlan().stages[0],
        latestProgressNote: {
          createdAt: 1,
          evidence: ['能说出切线和瞬时变化率的关系'],
          id: 'note-1',
          planId: 'plan-1',
          recommendedNextActions: ['先把导数符号和切线斜率一一对应起来。'],
          stageId: 'stage-1',
          summary: '已经有初步直觉，但符号和图像之间还没完全连起来。',
          weakPoints: ['导数符号和斜率对应'],
        },
      },
    ],
  });
  const tasks = buildStudentPracticeTasks(plan, createMemory());

  assert.equal(tasks[0].title, '按反馈补强 导数入门');
  assert.match(tasks[0].description, /导数符号和切线斜率/);
  assert.equal(tasks[2].title, '针对薄弱点练习');
  assert.match(tasks[2].description, /导数符号和斜率对应/);
  assert.equal(
    tasks[2].href,
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E5%92%8C%E6%96%9C%E7%8E%87%E5%AF%B9%E5%BA%94',
  );
});

test('buildStudentPracticeTasks sends generic stage continuation to student tutor', () => {
  const tasks = buildStudentPracticeTasks(createPlan(), createMemory());

  assert.equal(tasks[0].title, '继续 导数入门');
  assert.equal(tasks[0].href, '/student/tutor/learn?launch=current-stage');
});

test('buildStudentPracticeTasks skips weak-point recommendations already marked completed', () => {
  const tasks = buildStudentPracticeTasks(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能说出切线和瞬时变化率的关系'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先把导数符号和切线斜率一一对应起来。'],
            stageId: 'stage-1',
            summary: '已经有初步直觉，但符号和图像之间还没完全连起来。',
            weakPoints: ['导数符号和斜率对应'],
          },
        },
      ],
    }),
    createMemory({ weakPoints: ['长期薄弱点'] }),
    {
      'review:导数符号和斜率对应': {
        itemKey: 'review:导数符号和斜率对应',
        status: 'completed',
        updatedAt: 10,
      },
    },
  );

  assert.equal(tasks.find((task) => task.id === 'review-weak-point'), undefined);
});

test('buildStudentPracticeTutorLinks combines practice quick actions and ranked related sessions', () => {
  const links = buildStudentPracticeTutorLinks(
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
            summary: '还需要补强符号理解。',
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
        updatedAt: 4,
      },
      {
        id: 'session-2',
        isPinned: false,
        preview: '专项补强：导数符号理解',
        title: '专项补强：导数符号理解',
        updatedAt: 3,
      },
      {
        id: 'session-3',
        isPinned: false,
        preview: '复盘目标：看懂导数的几何意义',
        title: '复盘目标：看懂导数的几何意义',
        updatedAt: 2,
      },
    ],
  );

  assert.equal(links.actionCards[0].title, '继续当前阶段');
  assert.equal(links.actionCards[1].title, '专项补强：导数符号理解');
  assert.equal(links.actionCards[2].title, '复盘目标：看懂导数的几何意义');
  assert.equal(links.relatedSessions[0].badge, '当前阶段');
  assert.equal(links.relatedSessions[1].badge, '当前卡点');
});

test('buildStudentPracticeTutorLinks falls back to diagnose and review when no plan exists', () => {
  const links = buildStudentPracticeTutorLinks(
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

test('student practice href helpers build and normalize focused practice links', () => {
  assert.equal(
    buildStudentPracticeHref({
      focus: 'recovery',
      source: 'report',
      topic: '导数符号理解',
    }),
    '/student/practice?focus=recovery&source=report&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
  );
  assert.equal(normalizeStudentPracticeFocus('assessment'), 'assessment');
  assert.equal(normalizeStudentPracticeFocus(['daily']), 'daily');
  assert.equal(normalizeStudentPracticeFocus('unknown'), null);
});

test('student practice focus helpers find matching modes and build focus notes', () => {
  const modes = buildStudentExerciseModes(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能复述导数定义'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先画图再解释符号。'],
            stageId: 'stage-1',
            summary: '还需要继续补强图像和符号之间的对应。',
            weakPoints: ['图像与符号对应'],
          },
        },
      ],
    }),
    createMemory({ weakPoints: ['长期薄弱点'] }),
  );

  const matchedMode = findStudentPracticeModeByTopic(modes, '图像与符号对应');
  assert.equal(matchedMode?.title, '薄弱点专项');
  assert.match(
    getStudentPracticeFocusNote({
      focus: 'daily',
      matchedModeTitle: matchedMode?.title ?? null,
      topic: '图像与符号对应',
    }) ?? '',
    /薄弱点专项/,
  );
  assert.equal(getStudentPracticeFocusNote({ focus: 'assessment' }), '你是从复习安排里回到阶段测评的，建议先完成测评区，再看补强是否真正生效。');
  assert.equal(
    getStudentPracticePreferredRecoveryMode(
      [
        { id: 'recovery-a', title: '补强：图像与符号对应', description: '', drills: [] },
        { id: 'recovery-b', title: '补强：极限定义', description: '', drills: [] },
      ],
      '图像与符号对应',
      null,
    )?.id,
    'recovery-a',
  );
  assert.equal(
    getStudentPracticePreferredExerciseMode(modes, '图像与符号对应', null)?.id,
    'weak-point',
  );
  assert.match(
    getStudentPracticeModePriorityHint({
      focus: null,
      highlightedWeakPoint: '图像与符号对应',
      matchedModeTitle: '薄弱点专项',
    }) ?? '',
    /薄弱点专项/,
  );
});

test('student practice tutor href helpers map recovery and exercise modes to shared tutor routes', () => {
  assert.equal(
    getStudentPracticeRecoveryTutorHref(
      { title: '补强：导数符号理解' },
      '旧卡点',
    ),
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
  );
  assert.equal(
    getStudentPracticeRecoveryTutorHref(
      { title: '按阶段反馈补强' },
      '导数与斜率对应',
    ),
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E4%B8%8E%E6%96%9C%E7%8E%87%E5%AF%B9%E5%BA%94',
  );
  assert.equal(
    getStudentPracticeRecoveryTutorHref(
      { title: '按阶段反馈补强' },
      null,
    ),
    '/student/tutor/learn?launch=current-stage',
  );
  assert.equal(
    getStudentPracticeExerciseTutorHref(
      { id: 'weak-point' },
      '导数符号理解',
    ),
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7%E7%90%86%E8%A7%A3',
  );
  assert.equal(
    getStudentPracticeExerciseTutorHref(
      { id: 'self-check' },
      '导数符号理解',
    ),
    '/student/tutor/learn?launch=diagnose',
  );
  assert.equal(
    getStudentPracticeExerciseTutorHref(
      { id: 'foundation' },
      '导数符号理解',
    ),
    '/student/tutor/learn?launch=current-stage',
  );
});

test('getStudentPracticeHighlightedWeakPoint prefers stage progress-note weak points', () => {
  const highlightedWeakPoint = getStudentPracticeHighlightedWeakPoint(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能复述导数定义'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先画图再解释符号。'],
            stageId: 'stage-1',
            summary: '还需要继续补强图像和符号之间的对应。',
            weakPoints: ['图像与符号对应'],
          },
        },
      ],
    }),
    createMemory({ weakPoints: ['长期薄弱点'] }),
  );

  assert.equal(highlightedWeakPoint, '图像与符号对应');
});

test('buildStudentReportMetrics summarizes plan, memory, and session counts', () => {
  const metrics = buildStudentReportMetrics(
    createPlan(),
    createMemory({
      currentLevel: '高一基础',
      weakPoints: ['导数符号'],
    }),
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

  assert.equal(metrics[0].value, '0/1');
  assert.equal(metrics[2].value, '高一基础');
  assert.equal(metrics[4].value, '1');
});

test('buildStudentReportHighlights falls back to current learning focus when no recent session exists', () => {
  const highlights = buildStudentReportHighlights(
    createPlan(),
    createMemory(),
    [],
  );

  assert.equal(highlights[0].title, '当前正在学习 导数入门');
  assert.equal(highlights.length, 1);
});

test('buildStudentReportHighlights adds tutor actions for weak points and recent sessions', () => {
  const highlights = buildStudentReportHighlights(
    createPlan(),
    createMemory({ weakPoints: ['导数符号'] }),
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

  assert.equal(highlights[0].cta, '进入阶段导学');
  assert.equal(highlights[0].href, '/student/tutor/learn?launch=current-stage');
  assert.equal(highlights[1].cta, '专项补强');
  assert.equal(
    highlights[1].href,
    '/student/tutor/learn?launch=weak-point&topic=%E5%AF%BC%E6%95%B0%E7%AC%A6%E5%8F%B7',
  );
  assert.equal(highlights[2].cta, '恢复这次学习');
  assert.equal(highlights[2].href, '/student/tutor/learn?session=session-1');
});

test('buildStudentReportHighlights falls back to mastery when weak points are completed', () => {
  const highlights = buildStudentReportHighlights(
    createPlan(),
    createMemory({
      masteredConcepts: ['看懂导数的几何意义'],
      weakPoints: ['导数符号'],
    }),
    [],
    {
      'review:导数符号': {
        itemKey: 'review:导数符号',
        status: 'completed',
        updatedAt: 10,
      },
    },
  );

  assert.equal(highlights[1].title, '最近已沉淀的稳定掌握内容');
  assert.equal(
    highlights[1].href,
    '/student/tutor/learn?launch=review-goal&topic=%E7%9C%8B%E6%87%82%E5%AF%BC%E6%95%B0%E7%9A%84%E5%87%A0%E4%BD%95%E6%84%8F%E4%B9%89',
  );
});

test('buildStudentReportTutorLinks combines report quick actions and ranked related sessions', () => {
  const links = buildStudentReportTutorLinks(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能复述导数和切线的关系'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先把导数符号和切线斜率一一对应起来。'],
            stageId: 'stage-1',
            summary: '基础概念已建立，但还需要补强符号理解。',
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
        updatedAt: 4,
      },
      {
        id: 'session-2',
        isPinned: false,
        preview: '专项补强：导数符号理解',
        title: '专项补强：导数符号理解',
        updatedAt: 3,
      },
      {
        id: 'session-3',
        isPinned: false,
        preview: '复盘目标：看懂导数的几何意义',
        title: '复盘目标：看懂导数的几何意义',
        updatedAt: 2,
      },
    ],
  );

  assert.equal(links.actionCards[0].title, '继续当前阶段');
  assert.equal(links.actionCards[1].title, '专项补强：导数符号理解');
  assert.equal(links.actionCards[2].title, '复盘目标：看懂导数的几何意义');
  assert.equal(links.relatedSessions[0].badge, '当前阶段');
  assert.equal(links.relatedSessions[1].badge, '当前卡点');
});

test('buildStudentReportTutorLinks falls back to diagnose and memory weak points when no plan exists', () => {
  const links = buildStudentReportTutorLinks(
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

test('buildStudentExerciseModes creates foundation, weak-point, and self-check sets', () => {
  const modes = buildStudentExerciseModes(
    createPlan(),
    createMemory({ weakPoints: ['导数符号'] }),
  );

  assert.equal(modes[0].title, '基础巩固');
  assert.equal(modes[1].title, '薄弱点专项');
  assert.equal(modes[2].title, '测评前自检');
  assert.ok(modes[2].drills.length > 0);
  assert.match(modes[0].drills[0].id, /^foundation-/);
});

test('buildStudentExerciseModes turns latest progress notes into weak-point and self-check drills', () => {
  const modes = buildStudentExerciseModes(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能复述导数的几何意义'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['用一个图像例子解释导数为什么能表示瞬时变化率。'],
            stageId: 'stage-1',
            summary: '基础概念已建立，但表达还不够稳。',
            weakPoints: ['瞬时变化率的直觉表达'],
          },
        },
      ],
    }),
    createMemory({ weakPoints: ['长期记忆里的旧卡点'] }),
  );

  assert.match(modes[1].drills[0].prompt, /瞬时变化率的直觉表达/);
  assert.match(modes[2].drills[0].prompt, /图像例子解释导数/);
});

test('buildStudentRecoveryModes falls back to latest progress note weak points before memory weak points', () => {
  const modes = buildStudentRecoveryModes(
    createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能复述导数定义'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['先画图再解释符号。'],
            stageId: 'stage-1',
            summary: '还需要继续补强图像和符号之间的对应。',
            weakPoints: ['图像与符号对应'],
          },
        },
      ],
    }),
    createMemory({ weakPoints: ['长期薄弱点'] }),
  );

  assert.equal(modes[0].title, '按阶段反馈补强');
  assert.match(modes[0].drills[0].prompt, /图像与符号对应/);
});
