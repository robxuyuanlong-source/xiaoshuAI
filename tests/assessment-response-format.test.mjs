import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeLearningPlanAssessmentDraft,
} from '../src/lib/learningPlan.ts';
import {
  describeStructuredAnswer,
  getQuestionResponseFormat,
  restoreStructuredAnswer,
  serializeStructuredAnswer,
} from '../src/lib/assessmentResponseFormat.ts';

test('normalizeLearningPlanAssessmentDraft keeps structured response formats', () => {
  const assessment = normalizeLearningPlanAssessmentDraft({
    answerKey: {
      q1: 'b',
      q2: 'x=4',
    },
    questions: [
      {
        id: 'q1',
        objectiveIds: ['obj-1'],
        prompt: '下面哪一步移项正确？',
        responseFormat: {
          kind: 'single_choice',
          options: [
            { id: 'a', label: '2x = 11 + 3' },
            { id: 'b', label: '2x = 11 - 3' },
          ],
        },
        type: 'application',
      },
      {
        id: 'q2',
        objectiveIds: ['obj-1'],
        prompt: '解方程 2x + 3 = 11。',
        responseFormat: {
          blanks: [{ id: 'x', label: 'x' }],
          kind: 'fill_blank',
        },
        type: 'application',
      },
    ],
    rubric: ['按关键结果评分'],
  });

  assert.ok(assessment);
  assert.equal(assessment.questions[0].responseFormat?.kind, 'single_choice');
  assert.equal(assessment.questions[0].responseFormat?.options?.[1].label, '2x = 11 - 3');
  assert.equal(assessment.questions[1].responseFormat?.kind, 'fill_blank');
});

test('structured answers serialize and restore for scoring prompts', () => {
  const format = getQuestionResponseFormat({
    kind: 'single_choice',
    options: [
      { id: 'a', label: '错误选项' },
      { id: 'b', label: '正确选项' },
    ],
  });
  const serialized = serializeStructuredAnswer(format, 'b');

  assert.match(serialized, /^\[structured-answer\]/);
  assert.match(serialized, /正确选项/);
  assert.equal(restoreStructuredAnswer(format, serialized), 'b');
  assert.equal(describeStructuredAnswer(format, 'b'), '选择：b. 正确选项');
});
