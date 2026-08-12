import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChatResponseStrategyPrompt } from '../src/lib/chatResponseStrategy.ts';
import {
  buildLearningStageKickoffPrompt,
  buildLearningStageQuickCheckPrompt,
} from '../src/lib/learningStageKickoffPrompt.ts';

test('buildChatResponseStrategyPrompt asks math explanations to unpack formula symbols for beginners', () => {
  const prompt = buildChatResponseStrategyPrompt({
    hasActiveLearningPlan: false,
    messages: [
      {
        content: '请详细讲解二次函数公式里的 a、b、c 分别是什么意思',
        role: 'user',
      },
    ],
    teachingMode: 'auto',
  });

  assert.ok(prompt.includes('逐个说明它们分别代表什么'));
  assert.ok(prompt.includes('默认把用户当成刚接触该公式的初学者'));
  assert.ok(prompt.includes('若用了公式，先翻译成自然语言'));
  assert.ok(prompt.includes('数学细讲稳定骨架：'));
  assert.ok(prompt.includes('这个概念/公式解决什么问题'));
  assert.ok(prompt.includes('宁可多写一步，也不要用“整理可得”“显然”直接跨到结论'));
  assert.ok(prompt.includes('遇到公式时的固定拆法：'));
  assert.ok(prompt.includes('任何公式变形都不要跳步'));
  assert.ok(prompt.includes('移项、通分、约分、配方、拆项、提取公因式、求和拆分、代入、换元'));
  assert.ok(prompt.includes('最后补一个极小例子、易错点或自检问题'));
});

test('buildChatResponseStrategyPrompt forbids skipping algebra steps in math derivations', () => {
  const prompt = buildChatResponseStrategyPrompt({
    hasActiveLearningPlan: false,
    messages: [
      {
        content: '为什么中心化后均值会变成 0？请把公式推导一步一步展开',
        role: 'user',
      },
    ],
    teachingMode: 'auto',
  });

  assert.ok(prompt.includes('任何代数化简、移项、通分、约分、配方、拆项、提取公因式、求和拆分、代入、换元、求导或积分规则应用，都不要省略中间步骤'));
  assert.ok(prompt.includes('只要写到公式推导，就按行推进；宁可多写一步，也不要用“整理可得”“显然”直接跨到结论'));
});

test('buildLearningStageKickoffPrompt carries beginner-friendly formula guidance into math stages', () => {
  const prompt = buildLearningStageKickoffPrompt(
    '高中数学复习',
    {
      description: '理解二次函数图像与公式参数的关系',
      id: 'stage-1',
      latestAssessment: null,
      latestAttempt: null,
      latestProgressNote: null,
      objectives: [
        { id: 'obj-1', required: true, title: '看懂二次函数中 a、b、c 的作用', type: 'concept' },
      ],
      passedAt: null,
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.75,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      planId: 'plan-1',
      prerequisites: ['一次函数'],
      stageIndex: 0,
      status: 'available',
      studyActions: ['观察公式与图像的对应关系'],
      title: '二次函数入门',
    },
  );

  assert.ok(prompt.includes('逐个说明它们分别代表什么'));
  assert.ok(prompt.includes('默认把用户当成刚接触该公式的初学者'));
  assert.ok(prompt.includes('数学细讲稳定骨架：'));
  assert.ok(prompt.includes('如何自检'));
  assert.ok(prompt.includes('宁可多写一步，也不要用“整理可得”“显然”直接跨到结论'));
  assert.ok(prompt.includes('遇到公式时的固定拆法：'));
  assert.ok(prompt.includes('任何公式变形都不要跳步'));
});

test('buildLearningStageQuickCheckPrompt keeps student answers lightweight', () => {
  const prompt = buildLearningStageQuickCheckPrompt(
    '高中数学复习',
    {
      description: '理解二次函数图像与公式参数的关系',
      id: 'stage-1',
      latestAssessment: null,
      latestAttempt: null,
      latestProgressNote: {
        createdAt: 1,
        evidence: ['能说出开口方向'],
        id: 'note-1',
        planId: 'plan-1',
        recommendedNextActions: ['先检查 a 的符号'],
        stageId: 'stage-1',
        summary: '对参数影响还不稳定。',
        weakPoints: ['a 的符号和开口方向'],
      },
      objectives: [
        { id: 'obj-1', required: true, title: '看懂二次函数中 a、b、c 的作用', type: 'concept' },
      ],
      passedAt: null,
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.75,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      planId: 'plan-1',
      prerequisites: ['一次函数'],
      stageIndex: 0,
      status: 'in_progress',
      studyActions: ['观察公式与图像的对应关系'],
      title: '二次函数入门',
    },
  );

  assert.ok(prompt.includes('只出 1 道 1-3 分钟能回答的小题'));
  assert.ok(prompt.includes('选择、判断、填空、排序或一句话解释'));
  assert.ok(prompt.includes('出题后立刻停下等待我回答'));
  assert.ok(prompt.includes('不要先公布答案或解析'));
  assert.ok(prompt.includes('a 的符号和开口方向'));
});
