import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatChatSessionSummaryForPrompt,
  getCompressedChatMessages,
  getRecentMessagesForSessionSummary,
  normalizeChatSessionSummary,
  shouldRefreshChatSessionSummary,
} from '../src/lib/chatSessionSummary.ts';

function createMessages(count, contentLength = 320) {
  return Array.from({ length: count }, (_, index) => ({
    content: `${index + 1}. ${'讲解内容'.repeat(Math.ceil(contentLength / 4))}`.slice(
      0,
      contentLength,
    ),
    role: index % 2 === 0 ? 'user' : 'assistant',
  }));
}

test('normalizeChatSessionSummary keeps stable fields and defaults', () => {
  const summary = normalizeChatSessionSummary({
    activeArtifacts: ['函数图像', '函数图像', '切线实验'],
    currentTopic: ' 导数与切线 ',
    explainedConcepts: ['导数定义', '切线斜率'],
    summary: ' 这是一段摘要 ',
    unresolvedPoints: ['为什么极限能表示斜率'],
    updatedAt: 123,
  });

  assert.equal(summary.currentTopic, '导数与切线');
  assert.deepEqual(summary.activeArtifacts, ['函数图像', '切线实验']);
  assert.equal(summary.summary, '这是一段摘要');
  assert.equal(summary.updatedAt, 123);
});

test('formatChatSessionSummaryForPrompt returns readable prompt text', () => {
  const prompt = formatChatSessionSummaryForPrompt(
    normalizeChatSessionSummary({
      activeArtifacts: ['排序动画'],
      currentTopic: '快速排序',
      explainedConcepts: ['分区过程'],
      summary: '已经讲过分区和递归结构。',
      unresolvedPoints: ['为什么平均复杂度是 O(n log n)'],
    }),
  );

  assert.ok(prompt?.includes('当前主题：快速排序'));
  assert.ok(prompt?.includes('当前活跃图示/画布：排序动画'));
});

test('getCompressedChatMessages uses summary plus recent messages when threshold is exceeded', () => {
  const messages = createMessages(12, 260);
  const summary = normalizeChatSessionSummary({
    currentTopic: '长会话摘要',
    summary: '这是一个稳定摘要。',
  });
  const compressed = getCompressedChatMessages(messages, summary);

  assert.equal(compressed.recentMessages.length, 8);
  assert.ok(compressed.summaryContext?.includes('长会话摘要'));
});

test('getCompressedChatMessages keeps all messages when below threshold', () => {
  const messages = createMessages(6, 80);
  const compressed = getCompressedChatMessages(messages, null);

  assert.equal(compressed.recentMessages.length, 6);
  assert.equal(compressed.summaryContext, null);
});

test('summary helper keeps recent cleaned messages and refresh threshold', () => {
  const messages = [
    { content: '  第一条   ', role: 'user' },
    { content: '', role: 'assistant' },
    { content: '第二条\n\n消息', role: 'assistant' },
  ];

  assert.deepEqual(getRecentMessagesForSessionSummary(messages), [
    { content: '第一条', role: 'user' },
    { content: '第二条 消息', role: 'assistant' },
  ]);
  assert.equal(shouldRefreshChatSessionSummary(createMessages(7)), false);
  assert.equal(shouldRefreshChatSessionSummary(createMessages(8)), true);
});
