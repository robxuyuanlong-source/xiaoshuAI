import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeLearningPlanGenerationInputForUser } from '../src/lib/learningPlanGeneration.ts';

test('admin can create a learning plan without a catalog math knowledge point', () => {
  const result = normalizeLearningPlanGenerationInputForUser(
    {
      currentLevel: '零基础',
      goal: '为新员工设计 4 周产品知识训练计划',
      weeklyHours: 3,
    },
    { role: 'admin' },
  );

  assert.equal(result.error, null);
  assert.equal(result.input?.goal, '为新员工设计 4 周产品知识训练计划');
  assert.equal(result.input?.knowledgePoint, null);
  assert.equal(result.input?.weeklyHours, 3);
});

test('adult learner can create a plan from a real-world goal without grade data', () => {
  const result = normalizeLearningPlanGenerationInputForUser(
    {
      goal: '学习摄影布光',
      knowledgePoint: null,
    },
    { role: 'learner' },
  );

  assert.equal(result.error, null);
  assert.equal(result.input?.goal, '学习摄影布光');
  assert.equal(result.input?.knowledgePoint, null);
});

test('learner catalog knowledge point is normalized from the server catalog', () => {
  const result = normalizeLearningPlanGenerationInputForUser(
    {
      goal: '我想学习一次函数',
      knowledgePoint: {
        id: 'g8-linear-function',
        title: '伪造标题',
      },
    },
    { role: 'learner' },
  );

  assert.equal(result.error, null);
  assert.equal(result.input?.knowledgePoint?.title, '一次函数');
  assert.equal(result.input?.knowledgePoint?.gradeLabel, '初二');
});
