import assert from 'node:assert/strict';
import test from 'node:test';

import { createEmptyLearningMemory } from '../src/lib/learningMemory.ts';
import { mergeLearningMemoryFromPracticeCompletion } from '../src/lib/learningMemorySync.ts';
import {
  getCompletedStudentPracticeTopics,
  resolveStudentPracticeSyncState,
} from '../src/lib/studentPracticeSync.ts';

function createMemory(overrides = {}) {
  return {
    ...createEmptyLearningMemory(),
    ...overrides,
  };
}

function createPlan(overrides = {}) {
  return {
    createdAt: 0,
    currentStageIndex: 0,
    goal: '提升导数薄弱点',
    id: 'plan-1',
    sourceMaterialSummary: null,
    stages: [
      {
        description: '理解导数和切线斜率之间的关系。',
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
        studyActions: ['先观察切线如何变化'],
        title: '导数入门',
      },
    ],
    status: 'active',
    title: '导数学习计划',
    updatedAt: 0,
    userId: 'user-1',
    ...overrides,
  };
}

test('getCompletedStudentPracticeTopics extracts completed weak-point topics from daily modes', () => {
  const topics = getCompletedStudentPracticeTopics({
    memory: createMemory(),
    plan: createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能解释导数定义'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['继续把导数符号和斜率对应起来。'],
            stageId: 'stage-1',
            summary: '还要补强导数符号理解。',
            weakPoints: ['导数符号理解'],
          },
        },
      ],
    }),
    state: {
      modes: {
        'weak-point': {
          drills: {
            'weak-point-1': {
              completed: true,
              notes: '完成专项补强',
            },
          },
        },
      },
      version: 1,
    },
    storageKeySuffix: 'modes',
  });

  assert.deepEqual(topics, ['导数符号理解']);
});

test('getCompletedStudentPracticeTopics ignores incomplete weak-point modes', () => {
  const topics = getCompletedStudentPracticeTopics({
    memory: createMemory(),
    plan: createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestProgressNote: {
            createdAt: 1,
            evidence: ['能解释导数定义'],
            id: 'note-1',
            planId: 'plan-1',
            recommendedNextActions: ['继续把导数符号和斜率对应起来。'],
            stageId: 'stage-1',
            summary: '还要补强导数符号理解。',
            weakPoints: ['导数符号理解'],
          },
        },
      ],
    }),
    state: {
      modes: {
        'weak-point': {
          drills: {
            'weak-point-1': {
              completed: false,
              notes: '',
            },
          },
        },
      },
      version: 1,
    },
    storageKeySuffix: 'modes',
  });

  assert.deepEqual(topics, []);
});

test('getCompletedStudentPracticeTopics extracts completed recovery topics from recovery modes', () => {
  const topics = getCompletedStudentPracticeTopics({
    memory: createMemory(),
    plan: createPlan({
      stages: [
        {
          ...createPlan().stages[0],
          latestAttempt: {
            assessmentId: 'assessment-1',
            createdAt: 1,
            evaluation: {
              fatalMisconceptions: [],
              nextActions: ['继续补强导数符号理解。'],
              objectives: [
                {
                  evidence: ['能说出切线和斜率关系'],
                  gaps: ['导数符号理解'],
                  objectiveId: 'obj-1',
                  score: 0.4,
                  status: 'fail',
                  title: '看懂导数的几何意义',
                },
              ],
              overallScore: 0.4,
              result: 'fail',
              summary: '当前仍需补强。',
            },
            id: 'attempt-1',
            planId: 'plan-1',
            result: 'fail',
            stageId: 'stage-1',
            userAnswers: {},
          },
        },
      ],
    }),
    state: {
      modes: {
        'recovery-obj-1': {
          drills: {
            'recovery-obj-1-1': {
              completed: true,
              notes: '完成补强',
            },
          },
        },
      },
      version: 1,
    },
    storageKeySuffix: 'recovery',
  });

  assert.deepEqual(topics, ['导数符号理解']);
});

test('mergeLearningMemoryFromPracticeCompletion clears completed weak points and keeps current goal visible', () => {
  const nextMemory = mergeLearningMemoryFromPracticeCompletion(
    createMemory({
      recentGoals: ['旧目标'],
      weakPoints: ['导数符号理解', '极限定义'],
    }),
    createPlan(),
    {
      completedWeakPoints: ['导数符号理解'],
    },
  );

  assert.deepEqual(nextMemory.weakPoints, ['极限定义']);
  assert.deepEqual(nextMemory.recentGoals, ['提升导数薄弱点', '旧目标']);
});

test('mergeLearningMemoryFromPracticeCompletion reopens weak points when practice is unchecked later', () => {
  const nextMemory = mergeLearningMemoryFromPracticeCompletion(
    createMemory({
      weakPoints: ['极限定义'],
    }),
    createPlan(),
    {
      reopenedWeakPoints: ['导数符号理解'],
    },
  );

  assert.deepEqual(nextMemory.weakPoints, ['导数符号理解', '极限定义']);
});

test('resolveStudentPracticeSyncState preserves stored topics for completed modes after memory updates', () => {
  const syncState = resolveStudentPracticeSyncState({
    memory: createMemory(),
    nextState: {
      __practiceSync: {
        completedModeTopics: {
          'weak-point': ['导数符号理解'],
        },
      },
      modes: {
        'weak-point': {
          drills: {
            'weak-point-1': {
              completed: true,
              notes: '继续保持完成状态',
            },
          },
        },
      },
      version: 1,
    },
    plan: createPlan(),
    previousState: {
      __practiceSync: {
        completedModeTopics: {
          'weak-point': ['导数符号理解'],
        },
      },
      modes: {
        'weak-point': {
          drills: {
            'weak-point-1': {
              completed: true,
              notes: '之前已完成',
            },
          },
        },
      },
      version: 1,
    },
    storageKeySuffix: 'modes',
  });

  assert.deepEqual(syncState.nextCompletedTopics, ['导数符号理解']);
  assert.deepEqual(syncState.newlyCompletedTopics, []);
  assert.deepEqual(syncState.reopenedTopics, []);
});

test('resolveStudentPracticeSyncState reopens topics when a previously completed mode is unchecked', () => {
  const syncState = resolveStudentPracticeSyncState({
    memory: createMemory(),
    nextState: {
      modes: {
        'weak-point': {
          drills: {
            'weak-point-1': {
              completed: false,
              notes: '',
            },
          },
        },
      },
      version: 1,
    },
    plan: createPlan(),
    previousState: {
      __practiceSync: {
        completedModeTopics: {
          'weak-point': ['导数符号理解'],
        },
      },
      modes: {
        'weak-point': {
          drills: {
            'weak-point-1': {
              completed: true,
              notes: '之前已完成',
            },
          },
        },
      },
      version: 1,
    },
    storageKeySuffix: 'modes',
  });

  assert.deepEqual(syncState.newlyCompletedTopics, []);
  assert.deepEqual(syncState.reopenedTopics, ['导数符号理解']);
});
