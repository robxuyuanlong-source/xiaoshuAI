import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { AI_USAGE_BOUNDARY_COPY, getAiUsageBoundaryCopy } from '../src/lib/aiUsageBoundary.ts';

const root = process.cwd();

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

test('每个场景的边界文案都声明不替代教师、学校或考试评价', () => {
  for (const [scene, copy] of Object.entries(AI_USAGE_BOUNDARY_COPY)) {
    assert.match(copy, /不替代/, `${scene} 文案应写明不替代人工评价`);
    assert.match(copy, /教师/, `${scene} 文案应点名教师评价`);
    assert.equal(getAiUsageBoundaryCopy(scene), copy);
  }
  assert.match(AI_USAGE_BOUNDARY_COPY.assessment, /学校考试评定|资格认证/);
  assert.match(AI_USAGE_BOUNDARY_COPY.report, /学历认证/);
});

test('产生 AI 结论的界面就地挂载边界提示', () => {
  const notice = readProjectFile('src/components/AiBoundaryNotice.tsx');
  const assessmentDialog = readProjectFile('src/components/StageAssessmentDialog.tsx');
  const planPanel = readProjectFile('src/components/LearningPlanPanel.tsx');
  const reportPage = readProjectFile('src/app/student/report/page.tsx');

  assert.match(notice, /getAiUsageBoundaryCopy\(scene\)/);
  assert.match(notice, /href="\/privacy"/);
  assert.match(assessmentDialog, /<AiBoundaryNotice className="mt-5" scene="assessment" \/>/);
  assert.match(planPanel, /scene="plan"/);
  assert.match(reportPage, /<AiBoundaryNotice scene="report" \/>/);
});

test('隐私说明与就地提示保持同一口径', () => {
  const privacyPage = readProjectFile('src/app/privacy/page.tsx');

  assert.match(privacyPage, /教育用途边界/);
  assert.match(privacyPage, /不构成考试承诺、学历认证/);
});
