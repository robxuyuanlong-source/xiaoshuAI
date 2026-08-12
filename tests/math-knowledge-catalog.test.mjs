import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDefaultKnowledgePointForGrade,
  getKnowledgePointsByGrade,
  getMathKnowledgePointById,
  getRecommendedKnowledgePointsForGrade,
  resolveDefaultKnowledgeGrade,
} from '../src/lib/mathKnowledgeCatalog.ts';

test('math knowledge catalog recommends points from the learner grade', () => {
  const points = getRecommendedKnowledgePointsForGrade('grade_8', 2);

  assert.equal(points.length, 2);
  assert.equal(points[0].gradeLevel, 'grade_8');
  assert.equal(points[0].title, '一次函数');
  assert.equal(points[1].gradeLabel, '初二');
});

test('math knowledge catalog can select another grade explicitly', () => {
  const point = getMathKnowledgePointById('g10-function-basic');

  assert.ok(point);
  assert.equal(point.gradeLevel, 'grade_10');
  assert.equal(point.stageLabel, '高中');
  assert.match(point.outcomes.join('；'), /函数性质/);
});

test('math knowledge catalog falls back by stage when grade is missing', () => {
  const resolvedGrade = resolveDefaultKnowledgeGrade(null, 'primary');
  const defaultPoint = getDefaultKnowledgePointForGrade(resolvedGrade);

  assert.equal(resolvedGrade, 'grade_1');
  assert.equal(defaultPoint?.gradeLevel, 'grade_1');
  assert.equal(getKnowledgePointsByGrade(null).length, 0);
});
