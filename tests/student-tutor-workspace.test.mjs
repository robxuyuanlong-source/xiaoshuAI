import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatJuniorTutorCopy,
  formatStudentTutorKickoffLabel,
  formatStudentTutorStageLabel,
  getStudentTutorWorkspaceConfig,
} from '../src/lib/studentTutorWorkspace.ts';

test('student tutor workspace simplifies junior experience', () => {
  const config = getStudentTutorWorkspaceConfig('junior');

  assert.equal(config.headerTitle, '今天的小挑战');
  assert.equal(config.stageUnit, '关');
  assert.equal(config.showTeachingModePicker, false);
  assert.equal(config.showTeachingModeStatus, false);
  assert.equal(config.showMobilePromptStrip, false);
  assert.equal(config.inputPlaceholder, '把不会的这一步告诉我，或者直接回答上面的题。');
});

test('student tutor workspace keeps richer controls for teen and senior', () => {
  const teenConfig = getStudentTutorWorkspaceConfig('teen');
  const seniorConfig = getStudentTutorWorkspaceConfig('senior');

  assert.equal(teenConfig.stageUnit, '阶段');
  assert.equal(seniorConfig.stageUnit, '阶段');
  assert.equal(teenConfig.showTeachingModePicker, true);
  assert.equal(seniorConfig.showTeachingModeStatus, true);
  assert.ok(seniorConfig.footerHints.some((hint) => hint.includes('当前目标')));
});

test('student tutor workspace formats stage labels by age theme', () => {
  assert.equal(formatStudentTutorStageLabel('junior', 0), '第 1 关');
  assert.equal(formatStudentTutorStageLabel('teen', 1), '第 2 阶段');
  assert.equal(
    formatStudentTutorKickoffLabel('继续', 'junior', 2, '数位与数的组成复习'),
    '继续第 3 关导学：数位与数的组成复习',
  );
});

test('student tutor workspace can rewrite stage copy for junior display', () => {
  assert.equal(formatJuniorTutorCopy('开始第 1 阶段导学：数位与数的组成复习'), '开始第 1 关导学：数位与数的组成复习');
  assert.equal(formatJuniorTutorCopy('继续当前阶段，准备进入下一阶段。'), '继续这一关，准备进入下一关。');
});
