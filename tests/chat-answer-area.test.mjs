import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatChatAnswerAreaSubmission,
  stripInternalAnswerAreaSubmissionInstructions,
} from '../src/lib/chatAnswerArea.ts';

test('formatChatAnswerAreaSubmission asks for next action without leaking internals', () => {
  const submission = formatChatAnswerAreaSubmission(
    {
      description: null,
      items: [
        {
          id: 'q1',
          prompt: '$3/4 \\times 8$ 等于多少？',
          responseFormat: { kind: 'numeric' },
        },
      ],
      submitLabel: '提交',
      title: '小检查题',
    },
    { q1: '6' },
  );

  assert.match(submission.displayContent, /我的答案：数值：6/);
  assert.doesNotMatch(submission.displayContent, /我完成了答题区/);
  assert.doesNotMatch(submission.displayContent, /请帮我批改/);
  assert.doesNotMatch(submission.displayContent, /请先逐题判断/);
  assert.doesNotMatch(submission.displayContent, /下一步/);
  assert.doesNotMatch(submission.displayContent, /answer-area/);
  assert.doesNotMatch(submission.displayContent, /follow-up-questions/);
  assert.doesNotMatch(submission.displayContent, /代码块/);
  assert.doesNotMatch(submission.displayContent, /必须输出/);
  assert.match(submission.requestContent, /请帮我批改/);
  assert.match(submission.requestContent, /请先逐题判断/);
  assert.match(submission.requestContent, /下一步/);
  assert.match(submission.requestContent, /我的答案：数值：6/);
});

test('stripInternalAnswerAreaSubmissionInstructions hides legacy leaked prompt lines', () => {
  const sanitized = stripInternalAnswerAreaSubmissionInstructions(
    [
      '我完成了答题区「下一步练习」，请帮我批改。',
      '请先逐题判断对错，再指出我最需要补的一处，不要直接展开太长。',
      '批改后请直接告诉我下一步该做什么。',
      '最后必须给出「下一步行动」，明确告诉我现在该做什么；如果需要我继续答题、重做或确认进入下一步，请输出 answer-area 代码块，不要只放在 follow-up-questions 里。',
      '',
      '1. 最后结果是多少？',
      '我的答案：数值：7.5',
    ].join('\n'),
  );

  assert.doesNotMatch(sanitized, /answer-area/);
  assert.doesNotMatch(sanitized, /follow-up-questions/);
  assert.doesNotMatch(sanitized, /我完成了答题区/);
  assert.doesNotMatch(sanitized, /请先逐题判断/);
  assert.doesNotMatch(sanitized, /批改后请直接告诉/);
  assert.match(sanitized, /我的答案：数值：7.5/);
});
