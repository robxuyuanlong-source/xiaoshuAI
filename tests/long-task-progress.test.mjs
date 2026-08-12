/**
 * 长任务等待文案与进度估算回归。
 *
 * 手册把「Demo 是否卡顿」算进产品体验，红线又要求核心 Demo 能被复现，
 * 所以等待期的三件事必须稳定：说清在做什么、报准已等多久、超时后给出可执行的下一步。
 * 这里同时校验文案表和公式，另外校验四处界面确实接上了同一套口径。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LONG_TASK_BUDGETS,
  describeLongTaskProgress,
  getLongTaskBudget,
} from '../src/lib/longTaskProgress.ts';

const root = process.cwd();

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

const TASKS = Object.keys(LONG_TASK_BUDGETS);

test('每个长任务的预算表都自洽', () => {
  assert.ok(TASKS.length >= 5);

  for (const task of TASKS) {
    const budget = getLongTaskBudget(task);
    assert.ok(budget.expectedMs > 0, `${task} 需要正的预计耗时`);
    assert.ok(budget.label.trim().length > 0, `${task} 缺少标题`);
    assert.ok(budget.stages.length >= 2, `${task} 至少要有分级提示`);

    const atMsList = budget.stages.map((stage) => stage.atMs);
    assert.deepEqual(
      atMsList,
      [...atMsList].sort((left, right) => left - right),
      `${task} 的提示必须按时间升序`,
    );
    assert.equal(new Set(atMsList).size, atMsList.length, `${task} 的提示时间点不能重复`);

    for (const stage of budget.stages) {
      assert.ok(stage.hint.trim().length > 0, `${task} 有空提示`);
    }

    // 超时状态必须有专属措辞，否则「等太久了」和「正常等待」会说同一句话。
    assert.equal(
      atMsList[atMsList.length - 1],
      budget.stalledAfterMs,
      `${task} 的最后一条提示应对应超时时刻`,
    );
    assert.ok(budget.stalledAfterMs > budget.expectedMs, `${task} 的超时阈值应晚于预计耗时`);
  }
});

test('提示按已等待时长切换，第一条之前保持安静', () => {
  const budget = getLongTaskBudget('plan_generate');
  const secondStage = budget.stages[1];

  assert.equal(describeLongTaskProgress({ elapsedMs: 0, task: 'plan_generate' }).hint, budget.stages[0].hint);
  assert.equal(
    describeLongTaskProgress({ elapsedMs: secondStage.atMs - 1, task: 'plan_generate' }).hint,
    budget.stages[0].hint,
  );
  assert.equal(
    describeLongTaskProgress({ elapsedMs: secondStage.atMs, task: 'plan_generate' }).hint,
    secondStage.hint,
  );

  // 保存这类快操作在头几秒不该弹说明，否则每次点击都闪一块提示。
  const writeBudget = getLongTaskBudget('plan_write');
  assert.ok(writeBudget.stages[0].atMs > 0);
  assert.equal(
    describeLongTaskProgress({ elapsedMs: writeBudget.stages[0].atMs - 1, task: 'plan_write' }).hint,
    null,
  );
  assert.ok(describeLongTaskProgress({ elapsedMs: writeBudget.stages[0].atMs, task: 'plan_write' }).hint);
});

test('进度条单调递增且永远到不了 100%', () => {
  const budget = getLongTaskBudget('assessment_grade');

  assert.equal(describeLongTaskProgress({ elapsedMs: 0, task: 'assessment_grade' }).percent, 0);
  assert.equal(
    describeLongTaskProgress({ elapsedMs: budget.expectedMs, task: 'assessment_grade' }).percent,
    85,
  );

  let previous = -1;
  for (let elapsedMs = 0; elapsedMs <= budget.expectedMs * 20; elapsedMs += 1_000) {
    const { percent } = describeLongTaskProgress({ elapsedMs, task: 'assessment_grade' });
    assert.ok(percent >= previous, `进度在 ${elapsedMs}ms 处回退了`);
    assert.ok(percent < 100, `进度在 ${elapsedMs}ms 处到达了 ${percent}%`);
    previous = percent;
  }

  // 等待没有上限的任务不画进度条：画出来的每个数字都是编的。
  assert.equal(describeLongTaskProgress({ elapsedMs: 9_000, task: 'chat_stream' }).percent, null);
  assert.equal(getLongTaskBudget('chat_stream').showsPercent, false);
});

test('超时状态在阈值处翻转', () => {
  const budget = getLongTaskBudget('chat_stream');

  assert.equal(
    describeLongTaskProgress({ elapsedMs: budget.stalledAfterMs - 1, task: 'chat_stream' }).isStalled,
    false,
  );
  assert.equal(
    describeLongTaskProgress({ elapsedMs: budget.stalledAfterMs, task: 'chat_stream' }).isStalled,
    true,
  );
});

test('已等待时长的读法与异常输入', () => {
  const read = (elapsedMs) =>
    describeLongTaskProgress({ elapsedMs, task: 'plan_generate' }).elapsedLabel;

  assert.equal(read(0), '已等待 0 秒');
  assert.equal(read(12_400), '已等待 12 秒');
  assert.equal(read(60_000), '已等待 1 分');
  assert.equal(read(95_000), '已等待 1 分 35 秒');

  // 时钟回拨或 NaN 不该让界面显示负数。
  assert.equal(read(-5_000), '已等待 0 秒');
  assert.equal(read(Number.NaN), '已等待 0 秒');
  assert.equal(describeLongTaskProgress({ elapsedMs: -1, task: 'plan_generate' }).percent, 0);
});

test('三处大模型等待与聊天流式等待都接上了同一个提示组件', () => {
  const notice = readProjectFile('src/components/LongTaskProgressNotice.tsx');
  assert.match(notice, /describeLongTaskProgress/);

  for (const relativePath of [
    'src/components/LearningPlanComposerDialog.tsx',
    'src/components/LearningPlanPanel.tsx',
    'src/components/StageAssessmentDialog.tsx',
    'src/components/StudentLearningFocusPanel.tsx',
    'src/components/student/StudentAssessmentSection.tsx',
  ]) {
    const source = readProjectFile(relativePath);
    assert.match(source, /LongTaskProgressNotice/, `${relativePath} 没有接等待提示`);
    assert.match(source, /busyTask/, `${relativePath} 没有接任务类型`);
  }

  // 计划相关的等待类型来自 hook，界面不再自己猜「现在在做什么」。
  const planHook = readProjectFile('src/lib/useLearningPlan.ts');
  assert.match(planHook, /planBusyStartedAt/);
  assert.match(planHook, /withBusyState\('plan_generate'/);
  assert.match(planHook, /withBusyState\('assessment_generate'/);
  assert.match(planHook, /withBusyState\('assessment_grade'/);
  assert.match(planHook, /withBusyState\('progress_refresh'/);
});

test('聊天流式等待可以被用户中断，且中断不算失败', () => {
  const chat = readProjectFile('src/components/ChatContainer.tsx');

  assert.match(chat, /new AbortController\(\)/);
  assert.match(chat, /signal: abortController\.signal/);
  assert.match(chat, /task="chat_stream"/);
  assert.match(chat, /onCancel=\{handleStreamCancel\}/);
  // 中断后的措辞要和真正的失败区分开，否则学习者会以为系统坏了。
  assert.match(chat, /isStreamAbortError/);
  assert.match(chat, /已停止等待这次回答/);

  // 两条 fetch 分支（带附件与不带附件）都要能被中断。
  assert.equal(chat.match(/signal: abortController\.signal/g).length, 2);
});
