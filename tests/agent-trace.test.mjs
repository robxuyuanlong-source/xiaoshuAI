import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildAgentTraceGroups,
  describeAgentWorkflowType,
  formatAgentTraceDuration,
  summarizeAgentTrace,
} from '../src/lib/agentTrace.ts';

function createEvent(overrides = {}) {
  return {
    createdAt: 1,
    durationMs: 1200,
    errorCode: null,
    id: 'event-1',
    inputSummary: '{"goal":"掌握卷积神经网络"}',
    resultSummary: '{"stageCount":5}',
    status: 'completed',
    step: 'planning',
    toolName: 'plan.generate',
    workflowId: 'workflow-1',
    workflowType: 'learning_cycle',
    ...overrides,
  };
}

test('按 workflowId 分组，组内按发生顺序排列', () => {
  const groups = buildAgentTraceGroups([
    createEvent({ createdAt: 300, id: 'c', step: 'assessing', toolName: 'assessment.grade' }),
    createEvent({ createdAt: 100, id: 'a', step: 'diagnosing', toolName: 'diagnosis.score' }),
    createEvent({ createdAt: 200, id: 'b' }),
  ]);

  assert.equal(groups.length, 1);
  assert.deepEqual(
    groups[0].steps.map((step) => step.id),
    ['a', 'b', 'c'],
  );
  assert.equal(groups[0].startedAt, 100);
  assert.equal(groups[0].endedAt, 300);
  assert.equal(groups[0].typeLabel, '学习闭环');
  assert.equal(groups[0].truncated, false);
});

test('组间按最近活动倒序排列', () => {
  const groups = buildAgentTraceGroups([
    createEvent({ createdAt: 100, id: 'old', workflowId: 'workflow-old' }),
    createEvent({ createdAt: 900, id: 'new', workflowId: 'workflow-new', workflowType: 'tutoring' }),
  ]);

  assert.deepEqual(
    groups.map((group) => group.id),
    ['workflow-new', 'workflow-old'],
  );
  assert.equal(groups[0].typeLabel, '导学会话');
});

test('任一步骤失败则整条链标记失败并保留错误类型', () => {
  const groups = buildAgentTraceGroups([
    createEvent({ createdAt: 100, id: 'a' }),
    createEvent({
      createdAt: 200,
      durationMs: 300,
      errorCode: 'AbortError',
      id: 'b',
      resultSummary: null,
      status: 'failed',
      step: 'teaching',
      toolName: 'tutor.teach',
    }),
  ]);

  assert.equal(groups[0].status, 'failed');
  assert.equal(groups[0].failedCount, 1);
  assert.equal(groups[0].steps[1].errorCode, 'AbortError');
  assert.equal(groups[0].steps[1].resultSummary, null);
});

test('进行中的步骤优先于已完成状态，但不覆盖失败', () => {
  const running = buildAgentTraceGroups([
    createEvent({ createdAt: 100, id: 'a' }),
    createEvent({ createdAt: 200, durationMs: null, id: 'b', resultSummary: null, status: 'running' }),
  ]);
  assert.equal(running[0].status, 'running');
  assert.equal(running[0].steps[1].durationLabel, '耗时未记录');

  const failed = buildAgentTraceGroups([
    createEvent({ createdAt: 100, id: 'a', status: 'failed' }),
    createEvent({ createdAt: 200, durationMs: null, id: 'b', status: 'running' }),
  ]);
  assert.equal(failed[0].status, 'failed');
});

test('累计耗时把未记录耗时当作 0，不影响其他步骤', () => {
  const groups = buildAgentTraceGroups([
    createEvent({ createdAt: 100, durationMs: 1500, id: 'a' }),
    createEvent({ createdAt: 200, durationMs: null, id: 'b' }),
    createEvent({ createdAt: 300, durationMs: 500, id: 'c' }),
  ]);

  assert.equal(groups[0].totalDurationMs, 2000);
  assert.equal(groups[0].totalDurationLabel, '2.0 秒');
});

test('超出上限时截断步骤与任务链并标记截断', () => {
  const events = Array.from({ length: 5 }, (unused, index) =>
    createEvent({ createdAt: index + 1, id: `event-${index}` }),
  );
  const groups = buildAgentTraceGroups(events, { maxStepsPerGroup: 3 });

  assert.equal(groups[0].steps.length, 3);
  assert.equal(groups[0].truncated, true);
  assert.deepEqual(
    groups[0].steps.map((step) => step.id),
    ['event-0', 'event-1', 'event-2'],
  );

  const manyGroups = buildAgentTraceGroups(
    Array.from({ length: 4 }, (unused, index) =>
      createEvent({ createdAt: index + 1, id: `event-${index}`, workflowId: `workflow-${index}` }),
    ),
    { maxGroups: 2 },
  );
  assert.equal(manyGroups.length, 2);
  assert.deepEqual(
    manyGroups.map((group) => group.id),
    ['workflow-3', 'workflow-2'],
  );
});

test('步骤和工具都映射为中文标签，未知取值回退到原始键', () => {
  const groups = buildAgentTraceGroups([
    createEvent({ step: 'updating_memory', toolName: 'memory.update' }),
  ]);

  assert.equal(groups[0].steps[0].stepLabel, '记忆更新');
  assert.equal(groups[0].steps[0].toolLabel, '将学习证据和薄弱点写入长期记忆');
  assert.equal(describeAgentWorkflowType('unknown_flow'), 'unknown_flow');
});

test('耗时格式覆盖毫秒、秒、分钟和缺失值', () => {
  assert.equal(formatAgentTraceDuration(820), '820 毫秒');
  assert.equal(formatAgentTraceDuration(1234), '1.2 秒');
  assert.equal(formatAgentTraceDuration(82_000), '1 分 22 秒');
  assert.equal(formatAgentTraceDuration(120_000), '2 分');
  assert.equal(formatAgentTraceDuration(null), '耗时未记录');
  assert.equal(formatAgentTraceDuration(-1), '耗时未记录');
});

test('汇总统计任务链、调用次数、工具覆盖和失败链数量', () => {
  const groups = buildAgentTraceGroups([
    createEvent({ createdAt: 100, id: 'a', toolName: 'diagnosis.score' }),
    createEvent({ createdAt: 200, id: 'b', toolName: 'plan.generate' }),
    createEvent({
      createdAt: 300,
      id: 'c',
      status: 'failed',
      toolName: 'plan.generate',
      workflowId: 'workflow-2',
    }),
  ]);

  assert.deepEqual(summarizeAgentTrace(groups), {
    failedGroupCount: 1,
    groupCount: 2,
    stepCount: 3,
    toolCount: 2,
  });
});

test('空事件列表返回空分组，不抛错', () => {
  assert.deepEqual(buildAgentTraceGroups([]), []);
  assert.deepEqual(summarizeAgentTrace([]), {
    failedGroupCount: 0,
    groupCount: 0,
    stepCount: 0,
    toolCount: 0,
  });
});
