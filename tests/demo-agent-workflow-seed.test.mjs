import assert from 'node:assert/strict';
import test from 'node:test';

import { canTransitionAgentWorkflow } from '../src/lib/agentWorkflow.ts';
import { buildAgentTraceGroups } from '../src/lib/agentTrace.ts';
import { buildDemoAgentWorkflowEventRows } from '../src/lib/demoAgentWorkflowSeed.ts';

const NOW = 1_800_000_000_000;

test('演示事件按 workflowId 分成 5 条链，全部落在 now 之前', () => {
  const rows = buildDemoAgentWorkflowEventRows('demo-user', NOW);

  assert.equal(new Set(rows.map((row) => row.workflowId)).size, 5);
  assert.ok(rows.length >= 20);
  for (const row of rows) {
    assert.equal(row.userId, 'demo-user');
    assert.ok(row.createdAt < NOW, `事件 ${row.id} 的时间戳不应落在未来`);
    assert.ok(row.durationMs > 0);
  }
});

test('每条链的步骤顺序满足状态机允许的迁移', () => {
  const rows = buildDemoAgentWorkflowEventRows('demo-user', NOW);
  const chains = new Map();
  for (const row of rows) {
    const bucket = chains.get(row.workflowId) ?? [];
    bucket.push(row);
    chains.set(row.workflowId, bucket);
  }

  for (const [workflowId, bucket] of chains) {
    bucket.sort((left, right) => left.createdAt - right.createdAt);
    for (let index = 1; index < bucket.length; index += 1) {
      assert.ok(
        canTransitionAgentWorkflow(bucket[index - 1].step, bucket[index].step),
        `${workflowId} 中 ${bucket[index - 1].step} → ${bucket[index].step} 不是合法迁移`,
      );
    }
  }
});

test('包含且仅包含一条失败步骤，并在同一条链里被重试成功', () => {
  const rows = buildDemoAgentWorkflowEventRows('demo-user', NOW);
  const failed = rows.filter((row) => row.status === 'failed');

  assert.equal(failed.length, 1);
  assert.equal(failed[0].errorCode, 'AssessmentSchemaError');
  assert.equal(failed[0].resultSummary, null);

  const retry = rows.find(
    (row) =>
      row.workflowId === failed[0].workflowId &&
      row.toolName === failed[0].toolName &&
      row.createdAt > failed[0].createdAt &&
      row.status === 'completed',
  );
  assert.ok(retry, '失败步骤之后应有一次成功重试');
  assert.match(retry.inputSummary, /retryOf/);
});

test('输入摘要标注为演示种子且不含敏感字段', () => {
  const rows = buildDemoAgentWorkflowEventRows('demo-user', NOW);

  for (const row of rows) {
    assert.match(row.inputSummary, /"demoSeed":true/);
    assert.doesNotMatch(row.inputSummary, /password|token|api.?key|authorization/i);
  }
});

test('相同输入重复生成的行完全一致，便于重复播种', () => {
  assert.deepEqual(
    buildDemoAgentWorkflowEventRows('demo-user', NOW),
    buildDemoAgentWorkflowEventRows('demo-user', NOW),
  );
});

test('轨迹面板能把演示事件还原成 5 条任务链，其中一条含失败步骤', () => {
  const rows = buildDemoAgentWorkflowEventRows('demo-user', NOW);
  const groups = buildAgentTraceGroups([...rows].reverse());

  assert.equal(groups.length, 5);
  assert.equal(groups.filter((group) => group.status === 'failed').length, 1);
  assert.deepEqual(
    groups.map((group) => group.workflowType),
    ['tutoring', 'learning_cycle', 'learning_cycle', 'learning_cycle', 'learning_cycle'],
  );
  for (const group of groups) {
    assert.equal(group.truncated, false);
    assert.ok(group.totalDurationMs > 0);
  }
});
