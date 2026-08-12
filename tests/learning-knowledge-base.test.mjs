import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  formatLearningKnowledgeContext,
  getLearningKnowledgeEntryCount,
  searchLearningKnowledge,
  summarizeKnowledgeSearchTelemetry,
} from '../src/lib/learningKnowledgeBase.ts';

const root = process.cwd();

/** 每个学习方向都必须有可命中的代表性问题，否则 knowledge.search 会长期空转。 */
const COVERAGE_CASES = [
  { direction: 'algorithms', expectedId: 'algorithms-complexity-analysis', goal: '搞懂时间复杂度和大O记号怎么估算' },
  { direction: 'algorithms', expectedId: 'algorithms-dynamic-programming', goal: '动态规划的状态转移方程总是写不出来' },
  { direction: 'algorithms', expectedId: 'algorithms-graph-traversal', goal: '想弄清 BFS 和 Dijkstra 最短路的适用条件' },
  { direction: 'computer_science', expectedId: 'cnn-convolution-foundations', goal: '系统学习卷积神经网络与感受野计算' },
  { direction: 'computer_science', expectedId: 'cs-sql-query-foundations', goal: '补齐 SQL 查询里 join 和聚合的基础' },
  { direction: 'mathematics', expectedId: 'math-linear-algebra-foundations', goal: '线性代数的矩阵乘法和线性变换一直没打通' },
  { direction: 'mathematics', expectedId: 'math-calculus-derivatives-gradients', goal: '想真正理解偏导与梯度，再去看反向传播' },
  { direction: 'statistics', expectedId: 'statistics-model-validation', goal: '交叉验证怎么做才不会数据泄漏' },
  { direction: 'statistics', expectedId: 'statistics-linear-regression', goal: '线性回归的残差和共线性应该怎么检查' },
  { direction: 'statistics', expectedId: 'statistics-experiment-foundations', goal: '独立读懂工作里的 A/B 测试报告与置信区间' },
];

test('knowledge search returns traceable CNN sources and prerequisites', () => {
  const result = searchLearningKnowledge({
    direction: 'computer_science',
    goal: '系统学习卷积神经网络，并排查 CIFAR-10 训练过拟合问题',
  });

  assert.equal(result.matched, true);
  assert.ok(result.matches.some((match) => match.id === 'cnn-convolution-foundations'));
  assert.ok(result.matches.some((match) => match.sources.some((source) => source.url.startsWith('https://'))));
  assert.match(formatLearningKnowledgeContext(result), /来源：/);
});

test('knowledge search explains a no-match fallback without fabricating citations', () => {
  const result = searchLearningKnowledge({ direction: 'custom', goal: '学习一个尚未收录的主题' });

  assert.equal(result.matched, false);
  assert.deepEqual(result.matches, []);
  assert.match(formatLearningKnowledgeContext(result), /未命中内置知识目录/);
});

test('知识目录覆盖数学、统计、算法与计算机科学的代表性问题', () => {
  assert.ok(getLearningKnowledgeEntryCount() >= 16, '目录规模过小会让命中率长期偏低');

  for (const item of COVERAGE_CASES) {
    const result = searchLearningKnowledge({ direction: item.direction, goal: item.goal });
    assert.equal(result.matched, true, `${item.goal} 应命中内置目录`);
    assert.ok(
      result.matches.some((match) => match.id === item.expectedId),
      `${item.goal} 应命中 ${item.expectedId}，实际为 ${result.matches.map((match) => match.id).join(',') || '无'}`,
    );
  }
});

test('每个条目都有唯一 id、非空前置知识和可访问的 https 来源', () => {
  // 直接从源码断言，避免为了测试把整个目录再导出一遍。
  const source = readFileSync(path.join(root, 'src/lib/learningKnowledgeBase.ts'), 'utf8');
  const ids = [...source.matchAll(/^\s{4}id: '([^']+)',$/gm)].map((match) => match[1]);
  const urls = [...source.matchAll(/url: '([^']+)'/g)].map((match) => match[1]);

  assert.equal(ids.length, getLearningKnowledgeEntryCount());
  assert.equal(new Set(ids).size, ids.length, '条目 id 必须唯一');
  assert.ok(urls.length >= ids.length, '每个条目至少要有一个来源');

  for (const url of urls) {
    assert.match(url, /^https:\/\//, `${url} 必须是 https 来源`);
    assert.ok(!/example\.com|localhost|TODO/i.test(url), `${url} 不能是占位链接`);
  }

  for (const item of COVERAGE_CASES) {
    const result = searchLearningKnowledge({ direction: item.direction, goal: item.goal });
    for (const match of result.matches) {
      assert.ok(match.prerequisites.length > 0, `${match.id} 缺少前置知识`);
      assert.ok(match.summary.length > 20, `${match.id} 的摘要过短`);
      assert.ok(match.sources.length > 0, `${match.id} 缺少来源`);
    }
  }
});

test('同一输入的检索结果稳定，且返回条数有上限', () => {
  const input = { direction: 'computer_science', goal: '卷积神经网络训练与迁移学习，顺带复习矩阵乘法和梯度下降' };
  const first = searchLearningKnowledge(input);
  const second = searchLearningKnowledge(input);

  assert.deepEqual(
    first.matches.map((match) => match.id),
    second.matches.map((match) => match.id),
    '同一输入必须返回同一顺序，Demo 才可复现',
  );
  assert.ok(first.matches.length <= 3);
});

test('命中率埋点字段只包含条目 id 与分数，不含学习者输入', () => {
  const matchedSummary = summarizeKnowledgeSearchTelemetry(
    searchLearningKnowledge({ direction: 'algorithms', goal: '哈希表的负载因子与冲突处理' }),
  );

  assert.equal(matchedSummary.knowledgeMatched, true);
  assert.ok(matchedSummary.knowledgeMatchCount >= 1);
  assert.ok(matchedSummary.knowledgeMatchedIds.includes('algorithms-hash-tables'));
  assert.equal(matchedSummary.knowledgeEntryCount, getLearningKnowledgeEntryCount());
  assert.equal(matchedSummary.knowledgeStrategy, 'local-keyword-v1');
  assert.ok(matchedSummary.knowledgeTopScore > 1);
  assert.ok(
    !Object.keys(matchedSummary).some((key) => /query|goal/i.test(key)),
    '埋点字段不得携带学习者原始输入',
  );

  const missedSummary = summarizeKnowledgeSearchTelemetry(
    searchLearningKnowledge({ direction: 'custom', goal: '一个尚未收录的冷门主题' }),
  );
  assert.equal(missedSummary.knowledgeMatched, false);
  assert.equal(missedSummary.knowledgeMatchCount, 0);
  assert.equal(missedSummary.knowledgeTopScore, 0);
});

test('两个调用点都上报命中率，未命中同样落日志', () => {
  const generateRoute = readFileSync(path.join(root, 'src/app/api/learning-plans/generate/route.ts'), 'utf8');
  const toolPhase = readFileSync(path.join(root, 'src/lib/serverTutorToolPhase.ts'), 'utf8');

  for (const [name, content] of [['plan generate 路由', generateRoute], ['导学工具阶段', toolPhase]]) {
    assert.match(content, /createTelemetrySpan\('knowledge\.search'/, `${name} 缺少检索埋点`);
    assert.match(content, /summarizeKnowledgeSearchTelemetry\(/, `${name} 未上报命中率字段`);
  }

  assert.match(generateRoute, /invokedBy: 'plan_generate'/);
  assert.match(toolPhase, /invokedBy: 'model_tool_call'/);
});
