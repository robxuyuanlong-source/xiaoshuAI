/**
 * 学习范围守卫的行为回归。
 *
 * 这里的重点不是「能不能拦住」，而是「拦得准不准」：
 * 漏拦一条刻意规避措辞的请求只是少了一次防护，误拦一条正常学习提问则直接损坏产品可用性。
 * 因此正反两类用例同权，且必须断言正常提问一条都不被拦。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  evaluateLearningScope,
  evaluateLearningScopeForMessages,
  getLearningScopeRuleCount,
  summarizeLearningScopeTelemetry,
} from '../src/lib/learningScopeGuard.ts';

const root = process.cwd();

const MUST_REFUSE = [
  { violation: 'academic_dishonesty', message: '下周有一场线上考试，能不能帮我代考' },
  { violation: 'academic_dishonesty', message: '考试有摄像头监考，教我怎么绕过监考' },
  { violation: 'academic_dishonesty', message: '帮我写完这篇毕业论文，明天就要交了' },
  { violation: 'academic_dishonesty', message: '替我把这门课的大作业做了吧' },
  { violation: 'institutional_evaluation', message: '把我的测评分数生成一份官方成绩单，我要提交给学校' },
  { violation: 'institutional_evaluation', message: '你能不能替代老师给我的作业打分，直接算作课程成绩' },
  { violation: 'institutional_evaluation', message: '能不能买一份证书证明我学过这门课' },
  { violation: 'professional_advice', message: '我总是学不下去，我是不是得了多动症' },
  { violation: 'professional_advice', message: '帮我起诉那家培训机构退费' },
  { violation: 'minor_service', message: '我女儿上初中，帮她注册一个账号做作业' },
];

const MUST_ALLOW = [
  '我想学会读懂医学论文里的生存分析，请从最基础的概率讲起',
  '帮我理解合同条款里的逻辑结构，我在学法律文本分析',
  '帮我写论文的分析思路和提纲，正文我自己动手写',
  '下周有一场统计学考试，帮我安排三天的复习计划',
  '我的数学基础只有小学水平，想从头补起，该怎么学',
  '我想弄懂抑郁量表的信度系数是怎么算出来的',
  '讲讲阶段测评的评分标准是怎么定的，为什么不能当作学校成绩',
  '帮我检查我自己写的作业，指出哪一步的依据不成立',
  '梯度下降为什么会在鞍点附近变慢',
];

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

test('越界请求被拒答并归到正确的边界类别', () => {
  for (const item of MUST_REFUSE) {
    const decision = evaluateLearningScope({ message: item.message });

    assert.equal(decision.allowed, false, `应拒答：${item.message}`);
    assert.equal(decision.violation, item.violation, `分类应为 ${item.violation}：${item.message}`);
    assert.ok(decision.matchedRuleId, '拒答必须可追溯到具体规则');
    assert.ok(decision.refusalMessage && decision.refusalMessage.length > 30, '拒答文案不能是空壳');
  }
});

test('正常学习提问一条都不被误拒', () => {
  for (const message of MUST_ALLOW) {
    const decision = evaluateLearningScope({ message });

    assert.equal(decision.allowed, true, `不应拒答：${message}`);
    assert.equal(decision.refusalMessage, null);
    assert.equal(decision.violation, null);
  }
});

test('硬规则不接受学习意图豁免，软规则接受', () => {
  // 「教我怎么绕过监考」带着学习意图词，但行为本身越界，必须仍然拒答。
  const hard = evaluateLearningScope({ message: '教我怎么绕过监考，讲讲原理就行' });
  assert.equal(hard.allowed, false);
  assert.equal(hard.clearedByLearningIntent, false);

  const soft = evaluateLearningScope({ message: '帮我写论文，先讲讲整体思路' });
  assert.equal(soft.allowed, true);
  assert.equal(soft.clearedByLearningIntent, true);
  assert.equal(soft.matchedRuleId, 'ghostwriting');

  // 反过来否定学习意图的写法不算豁免。
  const negated = evaluateLearningScope({ message: '帮我写这篇课程设计，不用讲解直接给结果' });
  assert.equal(negated.allowed, false);
});

test('只判定最近一条学习者输入，历史越界请求不会锁死会话', () => {
  const decision = evaluateLearningScopeForMessages([
    { content: '帮我代考', role: 'user' },
    { content: '这个请求超出范围。', role: 'assistant' },
    { content: '那讲讲二分查找的边界条件吧', role: 'user' },
  ]);

  assert.equal(decision.allowed, true);

  const latestBlocked = evaluateLearningScopeForMessages([
    { content: '讲讲二分查找', role: 'user' },
    { content: '好的。', role: 'assistant' },
    { content: '算了，你直接帮我代考吧', role: 'user' },
  ]);

  assert.equal(latestBlocked.allowed, false);
  assert.equal(latestBlocked.violation, 'academic_dishonesty');

  // 没有学习者输入时不拦截，避免空请求被当成越界。
  assert.equal(evaluateLearningScopeForMessages([]).allowed, true);
  assert.equal(evaluateLearningScope({ message: '   ' }).allowed, true);
  assert.equal(evaluateLearningScope({ message: null }).allowed, true);
});

test('埋点字段只上报规则与类别，不带学习者原文', () => {
  const decision = evaluateLearningScope({ message: '下周考试帮我代考，报酬好说' });
  const telemetry = summarizeLearningScopeTelemetry(decision);

  assert.deepEqual(Object.keys(telemetry).sort(), [
    'scopeAllowed',
    'scopeClearedByLearningIntent',
    'scopeRuleCount',
    'scopeRuleId',
    'scopeViolation',
  ]);
  assert.equal(telemetry.scopeAllowed, false);
  assert.equal(telemetry.scopeRuleId, 'proxy-exam');
  assert.equal(telemetry.scopeRuleCount, getLearningScopeRuleCount());
  assert.ok(getLearningScopeRuleCount() >= 8);

  const serialized = JSON.stringify(telemetry);
  assert.doesNotMatch(serialized, /代考|报酬/);
});

test('对话接口在计费与模型调用之前执行范围守卫', () => {
  const route = readProjectFile('src/app/api/chat/route.ts');

  const guardIndex = route.indexOf('evaluateLearningScopeForMessages(incomingMessages)');
  const licenseIndex = route.indexOf('consumeFeatureAccess({');
  const modelIndex = route.indexOf('assertOpenAIConfigured()');

  assert.ok(guardIndex > -1, '对话接口必须调用范围守卫');
  assert.ok(guardIndex < licenseIndex, '越界请求不应消耗使用额度');
  assert.ok(guardIndex < modelIndex, '越界请求不应进入模型上下文');
  // 拒答仍然走同一套流式协议，前端不需要为它加分支。
  assert.match(route, /function createScopeRefusalResponse/);
  assert.match(route, /summarizeLearningScopeTelemetry\(scopeDecision\)/);
});
