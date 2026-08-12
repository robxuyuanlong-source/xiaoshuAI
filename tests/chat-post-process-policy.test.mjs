import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChatPostProcessPlan } from '../src/lib/chatPostProcessPolicy.ts';

function createMessages(values) {
  return values.map((content, index) => ({
    content,
    role: index % 2 === 0 ? 'user' : 'assistant',
  }));
}

test('buildChatPostProcessPlan enables summary and memory for sufficiently rich dialogue', () => {
  const messages = createMessages([
    '我最近一直在卡快速排序的分区过程，特别是不知道指针为什么这样移动。',
    '我们先把分区想成把小于基准的元素逐步送到左边的过程，再看指针怎么配合。',
    '如果数组里有重复元素，双指针交换的时候我就更容易乱掉。',
    '那我们就带着重复元素做一轮，并专门盯住 i、j 和基准值的位置变化。',
    '我能看懂第一轮，但递归下去以后我还是会忘记边界为什么这样切。',
    '说明你已经开始抓到局部过程了，接下来我们把边界条件和递归终止单独拎出来。',
    '那我应该怎么自己检查分区写得对不对？',
    '你可以先验证基准最终落点，再检查左右两边是否满足小于等于和大于等于的约束。',
  ]);

  const plan = buildChatPostProcessPlan({
    messages,
    stageId: 'stage-1',
    stageStatus: 'in_progress',
  });

  assert.equal(plan.summary.shouldRun, true);
  assert.equal(plan.learningMemory.shouldRun, true);
  assert.equal(plan.stageProgress.shouldRun, true);
  assert.ok(plan.summary.key?.startsWith('summary:'));
  assert.ok(plan.learningMemory.key?.startsWith('memory:'));
  assert.ok(plan.stageProgress.key?.startsWith('stage-1:stage:'));
});

test('buildChatPostProcessPlan skips refresh work when dialogue is too short', () => {
  const messages = createMessages([
    '讲一下导数。',
    '导数可以理解成函数在某一点附近的瞬时变化率。',
    '再举个例子。',
  ]);

  const plan = buildChatPostProcessPlan({
    messages,
    stageId: 'stage-2',
    stageStatus: 'available',
  });

  assert.equal(plan.summary.shouldRun, false);
  assert.equal(plan.learningMemory.shouldRun, false);
  assert.equal(plan.stageProgress.shouldRun, false);
  assert.equal(plan.summary.key, null);
  assert.equal(plan.learningMemory.key, null);
  assert.equal(plan.stageProgress.key, null);
});

test('buildChatPostProcessPlan produces stable fingerprints for unchanged content', () => {
  const messages = createMessages([
    '我想系统复习极限和连续，但是每次做到 epsilon-delta 都会卡住。',
    '那我们可以先把它翻译成距离控制问题，再逐步回到正式定义。',
    '我更喜欢先讲直觉，再回去看定义。',
    '这个偏好很稳定，后面我会继续先用图像和距离感来帮你建模。',
    '如果我要自己判断某一步是否合法，应该先看哪里？',
    '先检查量词顺序，再确认你控制的是自变量距离还是函数值距离。',
    '那我能不能先不碰正式证明，先做几个例子？',
    '可以，先把例子做顺，再回来看定义会轻松很多。',
  ]);

  const planA = buildChatPostProcessPlan({
    messages,
    stageId: 'stage-3',
    stageStatus: 'available',
  });
  const planB = buildChatPostProcessPlan({
    messages,
    stageId: 'stage-3',
    stageStatus: 'available',
  });

  assert.equal(planA.summary.key, planB.summary.key);
  assert.equal(planA.learningMemory.key, planB.learningMemory.key);
  assert.equal(planA.stageProgress.key, planB.stageProgress.key);
});
