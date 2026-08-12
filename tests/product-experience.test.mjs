import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

test('adult first-run flow leads from baseline setup to a focused goal action', () => {
  const onboarding = readProjectFile('src/components/student/StudentOnboardingDialog.tsx');
  const todayTask = readProjectFile('src/components/student/StudentHomeTodayTask.tsx');
  const dashboard = readProjectFile('src/components/student/StudentHomeDashboard.tsx');

  assert.match(onboarding, /首次设置 · 第 1 步，共 3 步/);
  assert.match(onboarding, /保存起点，下一步制定学习目标/);
  assert.match(onboarding, /aria-describedby="adult-onboarding-description"/);
  assert.match(onboarding, /required value=\{foundationLevel/);
  assert.match(onboarding, /background\.inert = true/);
  assert.match(onboarding, /keepFocusInsideDialog/);
  assert.match(todayTask, /isSenior \? '制定学习目标'/);
  assert.match(todayTask, /isSenior \? null/);

  const simplifiedState = dashboard.indexOf('if (!currentStage)');
  const supportContent = dashboard.indexOf('<SupportCard');
  assert.ok(simplifiedState > -1 && supportContent > simplifiedState);
});

test('route states and empty learning states share recoverable components', () => {
  const rootLoading = readProjectFile('src/app/loading.tsx');
  const rootError = readProjectFile('src/app/error.tsx');
  const loadingState = readProjectFile('src/components/AppLoadingState.tsx');
  const errorState = readProjectFile('src/components/AppErrorState.tsx');
  const practiceModes = readProjectFile('src/components/student/StudentPracticeModes.tsx');
  const reviewChecklist = readProjectFile('src/components/student/StudentReviewChecklist.tsx');

  assert.match(rootLoading, /AppLoadingState/);
  assert.match(rootError, /AppErrorState/);
  assert.match(loadingState, /aria-busy="true"/);
  assert.match(errorState, /重新加载/);
  assert.match(errorState, /返回首页/);
  assert.match(practiceModes, /StudentEmptyState/);
  assert.match(reviewChecklist, /StudentEmptyState/);
});

test('adult workspace keeps touch targets, focus indicators, and compact surfaces consistent', () => {
  const css = readProjectFile('src/app/globals.css');
  const report = readProjectFile('src/components/student/StudentReportDashboard.tsx');
  const login = readProjectFile('src/components/LoginForm.tsx');
  const composer = readProjectFile('src/components/LearningPlanComposerDialog.tsx');

  assert.match(css, /--claude-focus: #6f3f28/);
  assert.match(css, /outline: 3px solid var\(--claude-focus\)/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /\.theme-student-senior :where\(/);
  assert.match(report, /student-content-section/);
  assert.match(login, /aria-busy=\{isPending\}/);
  assert.match(login, /role="alert"/);
  assert.match(composer, /keepFocusInsideDialog/);
});

test('login and registration always expose the production Demo account entry', () => {
  const login = readProjectFile('src/components/LoginForm.tsx');
  const loginPage = readProjectFile('src/app/login/page.tsx');
  const demoRoute = readProjectFile('src/app/api/auth/demo/route.ts');

  assert.match(login, /使用 Demo 账号进入/);
  assert.match(login, /fetch\('\/api\/auth\/demo'/);
  assert.doesNotMatch(loginPage, /DEMO_MODE/);
  assert.doesNotMatch(demoRoute, /DEMO_MODE/);
  assert.match(demoRoute, /使用 Demo 账号登录系统/);
});

test('learning cycle exposes real navigation instead of static step cards', () => {
  const cycle = readProjectFile('src/components/student/LearningCyclePanel.tsx');

  assert.match(cycle, /import Link from 'next\/link'/);
  assert.match(cycle, /aria-current=\{state === 'current' \? 'step'/);
  assert.match(cycle, /href: '\/profile'/);
  assert.match(cycle, /href: '\/student\/tasks'/);
  assert.match(cycle, /href: '\/studio'/);
  assert.match(cycle, /buildStudentPracticeHref\(\{ focus: 'assessment' \}\)/);
  assert.match(cycle, /按建议继续导学/);
  assert.match(cycle, /先完成起点诊断/);
});

test('public home uses a multi-role color system without gradient text or decorative orbs', () => {
  const home = readProjectFile('src/components/home/ProductHome.tsx');
  const css = readProjectFile('src/app/page.module.css');

  assert.match(css, /--home-teal: var\(--claude-accent\)/);
  assert.match(css, /--home-coral: var\(--ui-support-accent\)/);
  assert.match(css, /--home-sky: color-mix\(/);
  assert.match(css, /--home-page: var\(--ui-shell-home-bg\)/);
  assert.doesNotMatch(css, /background-clip:\s*text/);
  assert.doesNotMatch(home, /glowOrb/);
  assert.doesNotMatch(home, /gridVeil/);
});

test('global skin owns adult colors across public, auth, student, studio, and admin shells', () => {
  const themeCss = readProjectFile('src/app/ui-theme.css');
  const themeConfig = readProjectFile('src/lib/appThemeConfig.ts');

  assert.match(themeConfig, /label: '清新绿'/);
  assert.match(themeCss, /body\[data-ui-theme='sage'\]/);
  assert.match(themeCss, /--ui-shell-home-bg:/);
  assert.match(themeCss, /--ui-shell-auth-bg:/);
  assert.match(themeCss, /--ui-shell-student-bg:/);
  assert.match(themeCss, /--ui-shell-studio-bg:/);
  assert.match(themeCss, /--ui-shell-admin-bg:/);
});
