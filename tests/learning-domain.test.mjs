import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectLearningDomainFromStage,
  detectLearningDomainFromText,
} from '../src/lib/learningDomain.ts';

test('detectLearningDomainFromText identifies math prompts', () => {
  assert.equal(
    detectLearningDomainFromText('请详细讲解导数和切线的关系'),
    'math',
  );
});

test('detectLearningDomainFromText identifies algorithm prompts', () => {
  assert.equal(
    detectLearningDomainFromText('用 BFS 解释图遍历过程和复杂度'),
    'algorithm',
  );
});

test('detectLearningDomainFromText falls back to general for broad prompts', () => {
  assert.equal(
    detectLearningDomainFromText('帮我把这个知识点讲清楚'),
    'general',
  );
});

test('detectLearningDomainFromStage infers stage domain from stage content', () => {
  const stage = {
    description: '学习快速排序的分治思想与复杂度分析',
    id: 'stage-1',
    latestAssessment: null,
    latestAttempt: null,
    latestProgressNote: null,
    objectives: [
      { id: 'obj-1', required: true, title: '理解快速排序分区过程', type: 'concept' },
    ],
    passedAt: null,
    passCriteria: {
      fatalMisconceptionsAllowed: 0,
      minimumObjectiveScore: 0.75,
      needsTransferQuestion: true,
      requiredObjectivesMustPass: true,
    },
    planId: 'plan-1',
    prerequisites: ['递归', '数组'],
    stageIndex: 0,
    status: 'available',
    studyActions: ['画出分区过程', '手写一次递归调用树'],
    title: '快速排序',
  };

  assert.equal(detectLearningDomainFromStage(stage), 'algorithm');
});
