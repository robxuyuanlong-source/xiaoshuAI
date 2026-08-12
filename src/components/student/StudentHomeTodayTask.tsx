import Link from 'next/link';
import type { AppUser } from '@/lib/authTypes';
import type { LearningMemory } from '@/lib/learningMemory';
import {
  getLearningPlanProgress,
  type LearningPlan,
  type LearningPlanStage,
} from '@/lib/learningPlan';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';
import {
  formatStudentHomeStageStatus,
  getStudentHomePrimaryActionLabel,
  getStudentHomeStageNextStep,
} from './studentHomeDashboardHelpers';

interface TodayTaskCardProps {
  currentStage: LearningPlanStage | null;
  isPlanBusy?: boolean;
  learningPlan: LearningPlan | null;
  onCreatePlan?: () => void;
  planFeedback?: string;
  primaryHref: string;
  practiceHref: string;
  studentTheme: StudentAgeTheme;
}

interface SupportCardProps {
  currentStage: LearningPlanStage | null;
  learningMemory: LearningMemory;
  practiceHref: string;
  studentTheme: StudentAgeTheme;
  weakPoints: string[];
}

interface ReminderCardProps {
  currentStage: LearningPlanStage | null;
  currentUser: AppUser;
  studentTheme: StudentAgeTheme;
}

export function TodayTaskCard({
  currentStage,
  isPlanBusy,
  learningPlan,
  onCreatePlan,
  planFeedback,
  primaryHref,
  practiceHref,
  studentTheme,
}: TodayTaskCardProps) {
  const progress = getLearningPlanProgress(learningPlan);
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';

  if (!currentStage) {
    return (
      <section className="student-panel-card claude-card rounded-[2.3rem] p-6 sm:p-8">
        {isJunior ? <div className="student-junior-companion" aria-hidden="true" /> : null}
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
          {isJunior ? '今日小岛' : isSenior ? '学习目标' : '今日学习'}
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--claude-text-100)] sm:text-4xl">
          {isJunior ? '先选一座小岛' : isSenior ? '先制定学习目标' : '先选一个知识点'}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--claude-text-300)] sm:text-base">
          {isJunior
            ? '不用看很多入口。选一个今天想学的小岛，我会陪你完成一个小挑战。'
            : isSenior
              ? '先确定一个清晰的能力目标，我会结合基线诊断拆成阶段任务、练习和复盘动作。'
              : '不用先看一堆信息。选一个要学的内容，我会把它拆成小阶段，然后带你一步一步做。'}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {onCreatePlan ? (
            <button
              className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isPlanBusy}
              onClick={onCreatePlan}
              type="button"
            >
              {isJunior ? '选择今日小岛' : isSenior ? '制定学习目标' : '选知识点开始学'}
            </button>
          ) : null}
          {isSenior ? null : (
            <Link
              className="claude-button-secondary rounded-full px-5 py-3 text-sm"
              href={buildStudentTutorHref({ launch: 'diagnose' })}
            >
              {isJunior ? '让小老师帮我看看' : '先做起点诊断'}
            </Link>
          )}
        </div>
        {planFeedback ? (
          <p className="mt-4 text-sm leading-6 text-[var(--claude-danger)]" role="alert">{planFeedback}</p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="student-panel-card claude-card rounded-[2.3rem] p-6 sm:p-8">
      {isJunior ? <div className="student-junior-companion" aria-hidden="true" /> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
            {isJunior ? '今日小岛' : isSenior ? '当前任务' : '今日学习'}
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--claude-text-100)] sm:text-4xl">
            {isJunior ? '今天闯这一关' : isSenior ? '今天先推进这里' : '今天先做这一步'}
          </h1>
        </div>
        <span className="claude-accent-pill w-fit rounded-full px-3 py-1 text-xs font-semibold">
          {isJunior
            ? `${progress.passedStages}/${progress.totalStages} 关`
            : `${progress.passedStages}/${progress.totalStages} 阶段`}
        </span>
      </div>

      <div className="mt-6 rounded-lg border border-[color:var(--claude-border-strong)] bg-[var(--claude-accent-soft)] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
            第 {currentStage.stageIndex + 1} {isJunior ? '关' : '阶段'}
          </span>
          <span className="text-xs font-semibold text-[var(--claude-accent)]">
            {formatStudentHomeStageStatus(currentStage.status)}
          </span>
        </div>
        <h2 className="mt-4 text-2xl font-semibold text-[var(--claude-text-100)]">
          {currentStage.title}
        </h2>
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-300)]">
          {getStudentHomeStageNextStep(currentStage)}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold"
          href={primaryHref}
        >
          {isJunior ? '开始闯关' : getStudentHomePrimaryActionLabel(currentStage)}
        </Link>
        <Link
          className="claude-button-secondary rounded-full px-5 py-3 text-sm"
          href={practiceHref}
        >
          {isJunior ? '来一颗星星题' : isSenior ? '补一个卡点' : '来一道小练习'}
        </Link>
      </div>
      {planFeedback ? (
        <p className="mt-4 text-sm leading-6 text-[var(--claude-danger)]" role="alert">{planFeedback}</p>
      ) : null}
    </section>
  );
}

export function SupportCard({
  currentStage,
  learningMemory,
  practiceHref,
  studentTheme,
  weakPoints,
}: SupportCardProps) {
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';
  const fallbackTopic =
    currentStage?.objectives[0]?.title ??
    learningMemory.masteredConcepts[0] ??
    learningMemory.recentGoals[0] ??
    null;

  return (
    <section className="student-panel-card claude-card rounded-[2rem] p-6">
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '小帮手提示' : isSenior ? '当前卡点优先级' : '如果卡住，就先练这里'}
      </p>
      {weakPoints.length > 0 ? (
        <>
          <p className="mt-3 text-xl font-semibold text-[var(--claude-text-100)]">
            {weakPoints[0]}
          </p>
          <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
            {isJunior
              ? '先做一个小例子，不用一次写很多。'
              : '先用一个小例子补一下，不需要一次写很多。'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(isJunior ? weakPoints.slice(0, 1) : weakPoints).map((point) => (
              <span className="claude-pill rounded-full px-3 py-1.5 text-xs" key={point}>
                {point}
              </span>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
          {fallbackTopic
            ? `可以围绕「${fallbackTopic}」做一次小复盘，确认自己真的会用。`
            : '先完成一轮导学，我再帮你找最需要练的地方。'}
        </p>
      )}
      <Link
        className="claude-button-secondary mt-5 inline-flex rounded-full px-4 py-2 text-sm"
        href={practiceHref}
      >
        {isJunior ? '帮我练一下' : isSenior ? '进入专项补强' : '针对它练一题'}
      </Link>
    </section>
  );
}

export function ReminderCard({
  currentStage,
  currentUser,
  studentTheme,
}: ReminderCardProps) {
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';

  return (
    <section className="student-panel-card claude-card rounded-[2rem] p-6">
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '今天的小约定' : isSenior ? '执行原则' : '你只需要记住'}
      </p>
      <p className="mt-3 text-2xl font-semibold leading-snug text-[var(--claude-text-100)]">
        {isJunior ? '完成这一关，就很棒。' : '做完当前这一步，再看下一步。'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {currentStage
          ? isSenior
            ? `围绕「${currentStage.title}」继续推进讲解、练习和复盘闭环。`
            : `我会围绕「${currentStage.title}」继续讲解、追问和出小题。`
          : `欢迎回来，${currentUser.displayName}。先写下要达到的能力目标，我们从最小的一步开始。`}
      </p>
    </section>
  );
}
