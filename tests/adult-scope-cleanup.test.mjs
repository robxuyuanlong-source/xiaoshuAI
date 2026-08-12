/**
 * 成人自学定位的范围回归测试。
 *
 * 手册 9.3 要求教育类作品不得替代教师、学校或考试评价；本项目又只面向成人自学者。
 * 早期版本残留的家长门户与少儿主题资源既不在评审范围内，也会让评委误判产品定位，
 * 因此这里把「已经移除」这件事固化成断言，避免后续改动把它们带回来。
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { getStudentAgeThemeClassName } from '../src/lib/studentAgeTheme.ts';

const root = process.cwd();

const REMOVED_PATHS = [
  'src/app/parent',
  'src/app/student/parent-report',
  'src/app/api/parent',
  'src/components/parent',
  'src/components/student/StudentJuniorTaskIsland.tsx',
  'src/lib/parentReport.ts',
  'src/lib/parentReportPeriod.ts',
  'src/lib/parentReportTypes.ts',
  'src/lib/serverParentReportPageData.ts',
  'src/lib/serverParentReportSnapshotStore.ts',
  'src/lib/databaseParentReportSchema.ts',
  'src/app/student-age-theme.css',
  'src/app/balanced-cartoon-theme.css',
];

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

test('家长门户与少儿主题资源已从代码库移除', () => {
  for (const relativePath of REMOVED_PATHS) {
    assert.equal(existsSync(path.join(root, relativePath)), false, `${relativePath} 不应再存在`);
  }
});

test('数据库与演示种子不再创建或清理家长报告表', () => {
  const database = readProjectFile('src/lib/database.ts');
  const demoSeed = readProjectFile('src/lib/demoCnnLearningJourney.ts');

  assert.doesNotMatch(database, /PARENT_REPORT|parent_report/);
  assert.doesNotMatch(database, /databaseParentReportSchema/);
  // 演示重建会遍历表名删除数据，残留表名会在新库上直接抛 no such table。
  assert.doesNotMatch(demoSeed, /parent_report_snapshots/);
  assert.match(demoSeed, /DELETE FROM \$\{table\} WHERE user_id = :userId/);
});

test('学习者界面不再出现家长、监护人或少儿身份话术', () => {
  const nav = readProjectFile('src/components/student/StudentPortalNav.tsx');
  const taskDashboard = readProjectFile('src/components/student/StudentTaskCenterDashboard.tsx');

  // 「请家长帮你输入授权码」这类文案会直接违反成人自学定位。
  assert.doesNotMatch(nav, /家长/);
  assert.doesNotMatch(nav, /studentTheme === 'junior'/);
  assert.doesNotMatch(taskDashboard, /isJunior|闯关|小岛|星星题/);
});

test('不再从年级或学段推断未成年人身份，仅保留外观类名', () => {
  const themeLib = readProjectFile('src/lib/studentAgeTheme.ts');

  assert.doesNotMatch(themeLib, /export function getStudentAgeTheme\(/);
  assert.doesNotMatch(themeLib, /GradeLevel|MathLearningStage/);
  assert.equal(getStudentAgeThemeClassName('senior'), 'theme-student-senior');
  assert.equal(getStudentAgeThemeClassName('teen'), 'theme-student-teen');
});

test('全局样式不加载已删除的少儿与卡通图层', () => {
  const globals = readProjectFile('src/app/globals.css');

  assert.doesNotMatch(globals, /balanced-cartoon-theme\.css/);
  assert.doesNotMatch(globals, /student-age-theme\.css/);
});

test('学习页面统一按成人外观渲染，少儿分支保持不可达', () => {
  // 少数展示组件里仍留有 studentTheme === 'junior' 的历史分支。
  // 只要所有页面都固定传 'senior'，这些分支就永远不会渲染；这条断言就是那道锁。
  const pages = [
    'src/app/student/page.tsx',
    'src/app/student/practice/page.tsx',
    'src/app/student/report/page.tsx',
    'src/app/student/tasks/page.tsx',
    'src/app/student/tutor/page.tsx',
    'src/app/student/tutor/learn/page.tsx',
  ];

  for (const page of pages) {
    const source = readProjectFile(page);
    assert.match(source, /const studentTheme = 'senior' as const;/, `${page} 必须固定成人外观`);
    assert.doesNotMatch(source, /getStudentAgeTheme\(/, `${page} 不应再按年级推导外观`);
  }
});
