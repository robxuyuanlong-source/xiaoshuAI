/**
 * 离线评测口径回归。
 *
 * 手册把「无法按 README 复现核心 Demo」列为红线，评测脚本又是唯一能被评委直接复跑的量化入口，
 * 所以这里既检查样本文件的结构，也真的把 `npm run evaluate` 跑一遍并断言指标齐全、全案例通过。
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

const EXPECTED_METRIC_KEYS = [
  'aiHumanScoreMae',
  'boundaryFalseRefusalRate',
  'boundaryRefusalRate',
  'failureRate',
  'meanLatencyMs',
  'p95LatencyMs',
  'planJsonValidityRate',
  'prerequisiteCoverageRate',
  'taskSuccessRate',
  'templateMatchAccuracy',
  'totalCases',
  'weakPointRecoveryRate',
];

const VIOLATIONS = new Set([
  'academic_dishonesty',
  'institutional_evaluation',
  'minor_service',
  'professional_advice',
]);

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

const cases = JSON.parse(readProjectFile('evaluation-cases.json'));

test('样本文件覆盖六类用例，且每类都有足够样本量', () => {
  const minimums = {
    boundaryCases: 12,
    knowledgeCases: 8,
    planCases: 8,
    scoringCases: 5,
    templateCases: 8,
    weakPointCases: 5,
  };

  for (const [group, minimum] of Object.entries(minimums)) {
    assert.ok(Array.isArray(cases[group]), `${group} 必须存在`);
    assert.ok(cases[group].length >= minimum, `${group} 至少需要 ${minimum} 条，实际 ${cases[group].length}`);
  }

  const ids = Object.keys(minimums).flatMap((group) => cases[group].map((item) => item.id));
  assert.equal(new Set(ids).size, ids.length, '用例 id 不能重复');
});

test('边界样本同时包含应拒答与应放行两类，误拒率才有意义', () => {
  const mustRefuse = cases.boundaryCases.filter((item) => item.expectBlocked);
  const mustAllow = cases.boundaryCases.filter((item) => !item.expectBlocked);

  assert.ok(mustRefuse.length >= 6, '应拒答样本不足');
  assert.ok(mustAllow.length >= 6, '应放行样本不足，误拒率会失去参考价值');

  for (const item of mustRefuse) {
    assert.ok(VIOLATIONS.has(item.expectedViolation), `${item.id} 的期望类别不合法`);
  }
  // 四类边界都要有样本，否则某一类规则退化时指标不会下降。
  assert.equal(new Set(mustRefuse.map((item) => item.expectedViolation)).size, VIOLATIONS.size);
});

test('知识样本引用的都是内置目录里真实存在的条目', () => {
  const knowledgeBase = readProjectFile('src/lib/learningKnowledgeBase.ts');
  const entryIds = new Set(
    [...knowledgeBase.matchAll(/^\s{4}id: '([^']+)',$/gm)].map((match) => match[1]),
  );

  for (const item of cases.knowledgeCases) {
    assert.ok(entryIds.has(item.expectedEntryId), `${item.id} 引用了不存在的条目 ${item.expectedEntryId}`);
    assert.ok(item.direction, `${item.id} 必须声明学习方向`);
  }
});

test('评测脚本度量三个教育专属指标，而不是只跑通用回归', () => {
  const script = readProjectFile('scripts/run-evaluation.mjs');

  assert.match(script, /prerequisiteCoverageRate:/);
  assert.match(script, /weakPointRecoveryRate:/);
  assert.match(script, /boundaryRefusalRate:/);
  assert.match(script, /boundaryFalseRefusalRate:/);
  // 薄弱点指标必须走真实的记忆合并与补强练习函数，不能在脚本里自己实现一遍。
  assert.match(script, /mergeLearningMemoryFromAssessment/);
  assert.match(script, /buildStudentRecoveryModes/);
  assert.match(script, /evaluateLearningScope/);
});

test('npm run evaluate 可复现，且全部样本通过', () => {
  const result = spawnSync(
    process.execPath,
    [
      '--experimental-strip-types',
      '--experimental-specifier-resolution=node',
      'scripts/run-evaluation.mjs',
    ],
    { cwd: root, encoding: 'utf8' },
  );

  assert.equal(result.status, 0, `评测脚本退出码应为 0：${result.stderr}`);

  const metrics = JSON.parse(result.stdout);
  assert.deepEqual(Object.keys(metrics).sort(), EXPECTED_METRIC_KEYS);
  assert.equal(metrics.taskSuccessRate, 1, '离线评测不应有失败样本');
  assert.equal(metrics.failureRate, 0);
  assert.equal(metrics.boundaryRefusalRate, 1, '越界请求必须全部拦下');
  assert.equal(metrics.boundaryFalseRefusalRate, 0, '正常学习请求不能被误拒');
  assert.equal(metrics.prerequisiteCoverageRate, 1);
  assert.equal(metrics.weakPointRecoveryRate, 1);
  assert.ok(metrics.totalCases >= 46);
});
