'use client';

import Link from 'next/link';
import { useState } from 'react';
import StudentDashboardHero, { StudentHeroMetric } from './StudentDashboardHero';
import StudentAssessmentSection from './StudentAssessmentSection';
import StudentPracticeModes from './StudentPracticeModes';
import StudentTutorActionGrid from './StudentTutorActionGrid';
import StudentTutorSessionRail from './StudentTutorSessionRail';
import type { AppUser } from '@/lib/authTypes';
import type { ChatSessionListItem } from '@/lib/chatSessions';
import {
  getCurrentLearningPlanStage,
  type LearningPlan,
} from '@/lib/learningPlan';
import type { LearningMemory } from '@/lib/learningMemory';
import type { StudentPracticeFocus } from '@/lib/studentPracticeHref';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentReviewItemStateMap } from '@/lib/studentPortal';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';
import {
  buildStudentPracticeTutorLinks,
  findStudentPracticeModeByTopic,
  getStudentPracticeFocusNote,
  getStudentPracticeModePriorityHint,
  getStudentPracticePreferredExerciseMode,
  getStudentPracticePreferredRecoveryMode,
  getStudentPracticeExerciseTutorHref,
  getStudentPracticeHighlightedWeakPoint,
  getStudentPracticeRecoveryTutorHref,
} from '@/lib/studentPracticeTutor';
import { useLearningPlan } from '@/lib/useLearningPlan';
import {
  buildStudentExerciseModes,
  buildStudentPracticeTasks,
  buildStudentRecoveryModes,
} from '@/lib/studentPractice';
import StudentPracticeTaskRail from './StudentPracticeTaskRail';

interface StudentPracticeDashboardProps {
  currentUser: AppUser;
  initialFocusSection?: StudentPracticeFocus | null;
  initialFocusSource?: 'report' | 'review-plan' | null;
  initialFocusTopic?: string | null;
  initialPlan: LearningPlan | null;
  learningMemory: LearningMemory;
  recentSessions: ChatSessionListItem[];
  reviewItemStateMap: StudentReviewItemStateMap;
  studentTheme?: StudentAgeTheme;
}

export default function StudentPracticeDashboard({
  currentUser,
  initialFocusSection = null,
  initialFocusSource = null,
  initialFocusTopic = null,
  initialPlan,
  learningMemory,
  recentSessions,
  reviewItemStateMap,
  studentTheme = 'teen',
}: StudentPracticeDashboardProps) {
  const isJunior = studentTheme === 'junior';
  const [feedback, setFeedback] = useState('');
  const {
    advanceStage,
    currentPlan,
    generateAssessment,
    isPlanBusy,
    planBusyStartedAt,
    planBusyTask,
    submitAssessment,
  } = useLearningPlan();
  const plan = currentPlan ?? initialPlan;
  const currentStage = getCurrentLearningPlanStage(plan);
  const assessment = currentStage?.latestAssessment ?? null;
  const latestAttempt = currentStage?.latestAttempt ?? null;
  const tasks = buildStudentPracticeTasks(plan, learningMemory, reviewItemStateMap);
  const exerciseModes = buildStudentExerciseModes(
    plan,
    learningMemory,
    reviewItemStateMap,
  );
  const recoveryModes = buildStudentRecoveryModes(
    plan,
    learningMemory,
    reviewItemStateMap,
  );
  const tutorLinks = buildStudentPracticeTutorLinks(
    plan,
    learningMemory,
    recentSessions,
    reviewItemStateMap,
  );
  const highlightedWeakPoint = getStudentPracticeHighlightedWeakPoint(
    plan,
    learningMemory,
    reviewItemStateMap,
  );
  const highlightedRecoveryMode = findStudentPracticeModeByTopic(
    recoveryModes,
    initialFocusSection === 'recovery' ? initialFocusTopic : null,
  );
  const highlightedExerciseMode = findStudentPracticeModeByTopic(
    exerciseModes,
    initialFocusSection === 'daily' ? initialFocusTopic : null,
  );
  const preferredRecoveryMode = getStudentPracticePreferredRecoveryMode(
    recoveryModes,
    highlightedWeakPoint,
    initialFocusSection === 'recovery' ? initialFocusTopic : null,
  );
  const preferredExerciseMode = getStudentPracticePreferredExerciseMode(
    exerciseModes,
    highlightedWeakPoint,
    initialFocusSection === 'daily' ? initialFocusTopic : null,
  );
  const focusMessage = getStudentPracticeFocusNote({
    focus: initialFocusSection,
    matchedModeTitle:
      highlightedRecoveryMode?.title ?? highlightedExerciseMode?.title ?? null,
    topic: initialFocusTopic,
  });
  const recoveryPriorityHint = getStudentPracticeModePriorityHint({
    focus: initialFocusSection,
    highlightedWeakPoint,
    matchedModeTitle: preferredRecoveryMode?.title ?? null,
  });
  const exercisePriorityHint = getStudentPracticeModePriorityHint({
    focus: initialFocusSection,
    highlightedWeakPoint,
    matchedModeTitle: preferredExerciseMode?.title ?? null,
  });
  const heroBadge =
    initialFocusSection === 'assessment'
      ? isJunior
        ? '这一关小检查优先'
        : '阶段检查优先'
      : initialFocusSource === 'report'
        ? isJunior
          ? '来自小脚印推荐'
          : '来自报告推荐'
        : initialFocusSection === 'recovery'
          ? isJunior
            ? '补一补的位置找到了'
            : '专项补强已定位'
          : initialFocusSection === 'daily'
            ? isJunior
              ? '今天练一练已对齐'
              : '日常练习已对齐'
            : highlightedWeakPoint
              ? `薄弱点：${highlightedWeakPoint}`
              : isJunior
                ? '练习小岛'
                : '练习中心';
  const spotlightTitle =
    initialFocusSection === 'assessment'
      ? isJunior
        ? '先完成这一关小检查'
        : '先完成本阶段检查'
      : initialFocusSection === 'recovery'
        ? preferredRecoveryMode?.title ?? '先处理专项补强流'
        : initialFocusSection === 'daily'
          ? preferredExerciseMode?.title ?? '先完成日常练习'
          : currentStage
            ? `围绕第 ${currentStage.stageIndex + 1} ${isJunior ? '关' : '阶段'}继续练习`
            : isJunior
              ? '先让小老师看看起点'
              : '先做一次起点诊断';
  const practicePrimaryHref =
    initialFocusSection === 'recovery' && preferredRecoveryMode
      ? getStudentPracticeRecoveryTutorHref(preferredRecoveryMode, highlightedWeakPoint)
      : initialFocusSection === 'daily' && preferredExerciseMode
        ? getStudentPracticeExerciseTutorHref(preferredExerciseMode, highlightedWeakPoint)
        : plan && currentStage
          ? buildStudentTutorHref({ launch: 'current-stage' })
          : buildStudentTutorHref({ launch: 'diagnose' });
  const practicePrimaryLabel =
    initialFocusSection === 'recovery'
      ? isJunior
        ? '带着这一步去问小老师'
        : '带着卡点进入导学'
      : initialFocusSection === 'daily'
        ? isJunior
          ? '边练边继续问'
          : '结合练习继续导学'
        : plan && currentStage
          ? isJunior
            ? '打开这一关导学'
            : '打开阶段导学'
          : isJunior
            ? '让小老师先看看'
            : '做起点诊断';
  const displayTutorLinks =
    isJunior
      ? {
          actionCards: tutorLinks.actionCards.map((card) => ({
            ...card,
            title: formatJuniorTutorCopy(card.title),
            description: formatJuniorTutorCopy(card.description),
          })),
          relatedSessions: tutorLinks.relatedSessions.map((session) => ({
            ...session,
            badge:
              session.badge === '当前阶段'
                ? '这一关'
                : formatJuniorTutorCopy(session.badge),
            title: formatJuniorTutorCopy(session.title),
            preview: formatJuniorTutorCopy(session.preview),
          })),
        }
      : tutorLinks;

  return (
    <div className="space-y-6">
      <StudentDashboardHero
        actions={
          <>
            <Link
              className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold"
              href={practicePrimaryHref}
            >
              {practicePrimaryLabel}
            </Link>
            <Link
              className="claude-button-secondary rounded-full px-5 py-3 text-sm"
              href="/student/tasks"
            >
              {isJunior ? '回到今日任务' : '回到学习任务'}
            </Link>
          </>
        }
        badge={heroBadge}
        description={
          isJunior
            ? '把这一关的小检查、补一补和练一练收在一起。你只要先做眼前这一小步，不用来回找入口。'
            : '把阶段测评、专项补强和日常练习并到一个面板里，让你先看清今天最该动手处理的部分，再决定是否切回导学继续追问。'
        }
        eyebrow={
          isJunior
            ? 'Practice Island'
            : initialFocusSource === 'report'
              ? 'Report Driven Practice'
              : 'Practice Center'
        }
        footer={
          <div className="flex flex-wrap gap-3">
            <StudentHeroMetric
              detail={currentStage ? currentStage.title : '创建计划后自动排布'}
              label={isJunior ? '当前这一关' : '当前阶段'}
              value={
                currentStage
                  ? `第 ${currentStage.stageIndex + 1} ${isJunior ? '关' : '阶段'}`
                  : '待建立'
              }
            />
            <StudentHeroMetric
              detail="按优先级收拢到右侧任务栏"
              label="今日任务"
              value={`${tasks.length} 项`}
            />
            <StudentHeroMetric
              detail={`专项 ${recoveryModes.length} 组 / 日常 ${exerciseModes.length} 组`}
              label="练习模式"
              value={`${recoveryModes.length + exerciseModes.length} 组`}
            />
          </div>
        }
        spotlightDescription={
          isJunior
            ? formatJuniorTutorCopy(
                focusMessage ??
                  currentStage?.description ??
                  '先用小题确认当前起点，再逐步分流到专项补强或日常练习。',
              )
            : focusMessage ??
              currentStage?.description ??
              '先用小题确认当前起点，再逐步分流到专项补强或日常练习。'
        }
        spotlightLabel={isJunior ? '现在先点这里' : '当前推荐入口'}
        spotlightTitle={spotlightTitle}
        title={isJunior ? '练习小岛' : '练习中心'}
      />

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div
          className={
            initialFocusSection === 'assessment'
              ? 'rounded-[2rem] ring-2 ring-[var(--claude-accent)] ring-offset-2 ring-offset-transparent'
              : undefined
          }
        >
          <StudentAssessmentSection
            assessment={assessment}
            busyStartedAt={planBusyStartedAt}
            busyTask={planBusyTask}
            currentStage={currentStage}
            feedback={feedback}
            isPlanBusy={isPlanBusy}
            latestAttempt={latestAttempt}
            onAdvanceStage={async () => {
              if (!plan || !currentStage) {
                return;
              }

              try {
                setFeedback('');
                await advanceStage(plan.id, currentStage.id);
              } catch (error) {
                setFeedback(error instanceof Error ? error.message : '阶段推进失败。');
              }
            }}
            onGenerateAssessment={async () => {
              if (!plan || !currentStage) {
                return;
              }

              try {
                setFeedback('');
                await generateAssessment(plan.id, currentStage.id);
              } catch (error) {
                setFeedback(error instanceof Error ? error.message : '阶段测评生成失败。');
              }
            }}
            onSubmitAssessment={async (answers) => {
              if (!plan || !currentStage || !assessment) {
                return;
              }

              try {
                setFeedback('');
                await submitAssessment(plan.id, currentStage.id, assessment.id, answers);
              } catch (error) {
                setFeedback(error instanceof Error ? error.message : '阶段测评提交失败。');
              }
            }}
            plan={plan}
            studentTheme={studentTheme}
          />
        </div>
        <StudentPracticeTaskRail tasks={tasks} studentTheme={studentTheme} />
      </section>

      <div className="claude-card rounded-[2rem] p-6">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">
          {isJunior ? '练习页小入口' : '练习页快捷导学'}
        </p>
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
          {isJunior
            ? '把最值得马上点回去继续问的小入口放在一起，少来回切换。'
            : '把练习里最值得马上切回去继续追问、补强或复盘的导学入口集中到这里，减少模式之间来回跳转的成本。'}
        </p>
        <StudentTutorActionGrid
          cards={displayTutorLinks.actionCards}
          description={
            isJunior
              ? '这些入口会优先对齐这一关、卡住的地方和最近的小脚印。'
              : '这些入口会优先对齐当前阶段、当前卡点、核心目标和最近学习记录。'
          }
          title={isJunior ? '继续这一关' : '练习页快捷导学'}
        />
      </div>

      <StudentTutorSessionRail
        sessions={displayTutorLinks.relatedSessions}
        studentTheme={studentTheme}
      />

      <StudentPracticeModes
        description={
          isJunior
            ? '把刚才不熟的这一步拆成一组小练习，先把这一小块补稳。'
            : '把最近测评暴露出的 gaps 自动沉淀成一条专项补强流，优先先把这些卡点拆开练透。'
        }
        getTutorHref={(mode) =>
          getStudentPracticeRecoveryTutorHref(mode, highlightedWeakPoint)
        }
        highlightedModeId={preferredRecoveryMode?.id ?? null}
        highlightedTopic={initialFocusSection === 'recovery' ? initialFocusTopic : null}
        highlightNote={
          initialFocusSection === 'recovery'
            ? isJunior
              ? formatJuniorTutorCopy(focusMessage ?? '建议先完成这组专项补强练习。')
              : focusMessage ?? '建议先完成这组专项补强练习。'
            : recoveryPriorityHint ?? undefined
        }
        isHighlighted={initialFocusSection === 'recovery'}
        modes={recoveryModes}
        storageKeySuffix="recovery"
        studentTheme={studentTheme}
        tutorCtaLabel={isJunior ? '带着这一步去问小老师' : '带着这个卡点去导学'}
        title={isJunior ? '补一补这一步' : '专项补强练习流'}
        userId={currentUser.id}
      />

      <StudentPracticeModes
        getTutorHref={(mode) =>
          getStudentPracticeExerciseTutorHref(mode, highlightedWeakPoint)
        }
        highlightedModeId={preferredExerciseMode?.id ?? null}
        highlightedTopic={initialFocusSection === 'daily' ? initialFocusTopic : null}
        highlightNote={
          initialFocusSection === 'daily'
            ? isJunior
              ? formatJuniorTutorCopy(focusMessage ?? '建议先完成这组日常练习。')
              : focusMessage ?? '建议先完成这组日常练习。'
            : exercisePriorityHint ?? undefined
        }
        isHighlighted={initialFocusSection === 'daily'}
        modes={exerciseModes}
        storageKeySuffix="modes"
        studentTheme={studentTheme}
        tutorCtaLabel={isJunior ? '边练边继续问' : '结合这个模式继续导学'}
        title={isJunior ? '平时练一练' : '日常练习模式'}
        userId={currentUser.id}
      />
    </div>
  );
}
