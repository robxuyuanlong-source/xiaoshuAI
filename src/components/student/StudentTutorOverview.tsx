import Link from 'next/link';
import type { ChatSessionListItem } from '@/lib/chatSessions';
import type { LearningPlan, LearningPlanStage } from '@/lib/learningPlan';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentTutorActionCard } from '@/lib/studentTutorCards';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';
import {
  formatJuniorTutorCopy,
  formatStudentTutorStageLabel,
  getStudentTutorWorkspaceConfig,
} from '@/lib/studentTutorWorkspace';
import StudentTutorActionGrid from './StudentTutorActionGrid';

interface StudentTutorOverviewProps {
  actionCards: StudentTutorActionCard[];
  currentStage: LearningPlanStage | null;
  learningPlan: LearningPlan | null;
  recommendedActions: string[];
  restoredSessionSummary: ChatSessionListItem | null;
  stageBadge: string;
  studentTheme?: StudentAgeTheme;
  weakPoints: string[];
}

function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

export default function StudentTutorOverview({
  actionCards,
  currentStage,
  learningPlan,
  recommendedActions,
  restoredSessionSummary,
  stageBadge,
  studentTheme = 'teen',
  weakPoints,
}: StudentTutorOverviewProps) {
  const workspaceConfig = getStudentTutorWorkspaceConfig(studentTheme);
  const actionCardsForDisplay =
    studentTheme === 'junior'
      ? actionCards.map((card) => ({
          ...card,
          description: formatJuniorTutorCopy(card.description),
          title: formatJuniorTutorCopy(card.title),
        }))
      : actionCards;
  const latestAttempt = currentStage?.latestAttempt ?? null;
  const latestProgressNote = currentStage?.latestProgressNote ?? null;
  const currentStageAction = actionCardsForDisplay.find((card) => card.id === 'current-stage');
  const primaryHref = currentStage
    ? currentStageAction?.href ?? buildStudentTutorHref({ launch: 'current-stage' })
    : buildStudentTutorHref({ launch: 'diagnose' });
  const primaryLabel = currentStage
    ? currentStage.status === 'in_progress'
      ? studentTheme === 'junior'
        ? '继续这一关'
        : '继续当前阶段学习'
      : studentTheme === 'junior'
        ? '开始这一关'
        : '开始当前阶段学习'
    : studentTheme === 'junior'
      ? '让小老师先看看'
      : '做一次起点诊断';

  return (
    <section className="claude-card rounded-[1.8rem] p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[var(--claude-accent)]">
            {workspaceConfig.headerEyebrow}
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
            {currentStage
              ? `${formatStudentTutorStageLabel(studentTheme, currentStage.stageIndex)} · ${currentStage.title}`
              : workspaceConfig.headerTitle}
          </h1>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
              {stageBadge}
            </span>
            {learningPlan ? (
              <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                {learningPlan.title}
              </span>
            ) : null}
            {restoredSessionSummary ? (
              <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                已接续记录
              </span>
            ) : null}
          </div>
          <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
            {restoredSessionSummary
              ? `当前已接续会话：「${restoredSessionSummary.title}」。你可以继续沿着这条学习记录往下学。`
              : currentStage
                ? latestProgressNote?.summary ??
                  latestAttempt?.evaluation.summary ??
                  currentStage.description
                : '这里会围绕你的学习计划、薄弱点和最近记录持续导学，帮助你把解释、练习和自检串起来。'}
          </p>
          {currentStage?.objectives.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {currentStage.objectives.map((objective) => (
                <span
                  className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                  key={objective.id}
                >
                  {objective.title}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="w-full shrink-0 lg:w-[330px]">
          <Link
            className="claude-button-primary flex w-full justify-center rounded-full px-5 py-3 text-sm font-semibold"
            href={primaryHref}
          >
            {primaryLabel}
          </Link>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              className="claude-button-secondary rounded-full px-4 py-2 text-center text-sm"
              href="/student"
            >
              学习首页
            </Link>
            <Link
              className="claude-button-secondary rounded-full px-4 py-2 text-center text-sm"
              href={
                weakPoints[0]
                  ? buildStudentTutorHref({
                      launch: 'weak-point',
                      topic: weakPoints[0],
                    })
                  : '/student/tasks'
              }
            >
              {weakPoints[0]
                ? studentTheme === 'junior'
                  ? '补这一关卡点'
                  : '补当前卡点'
                : studentTheme === 'junior'
                  ? '今日任务'
                  : '学习任务'}
            </Link>
            <Link
              className="claude-button-secondary col-span-2 rounded-full px-4 py-2 text-center text-sm"
              href="/student/tasks"
            >
              {studentTheme === 'junior' ? '回到今日任务' : '回到学习任务'}
            </Link>
          </div>
        </div>
      </div>

      {currentStage ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              {studentTheme === 'junior' ? '这一关状态' : '阶段状态'}
            </p>
            <p className="mt-3 text-lg font-semibold text-[var(--claude-text-100)]">
              {stageBadge}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              预计投入 {currentStage.estimatedMinutes} 分钟；前置知识：
              {currentStage.prerequisites.join('；') || '无需额外前置知识'}。
            </p>
            <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
              通过标准：目标分至少{' '}
              {Math.round(currentStage.passCriteria.minimumObjectiveScore * 100)}%，
              {currentStage.passCriteria.requiredObjectivesMustPass
                ? '必达目标必须通过'
                : '允许个别目标待巩固'}
              。
            </p>
          </article>

          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              最近反馈
            </p>
            <p className="mt-3 text-lg font-semibold text-[var(--claude-text-100)]">
              {latestAttempt
                ? `最近测评：${latestAttempt.result === 'pass' ? '通过' : latestAttempt.result === 'review' ? '待巩固' : '未通过'}`
                : latestProgressNote
                  ? studentTheme === 'junior'
                    ? '最近小提醒'
                    : '最近阶段判断'
                  : '等待新反馈'}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              {latestAttempt?.evaluation.summary ??
                latestProgressNote?.summary ??
                (studentTheme === 'junior'
                  ? '做完一轮讲解或小检查后，这里会出现更清楚的小提醒。'
                  : '完成一次导学、测评或阶段进度刷新后，这里会开始沉淀更明确的反馈。')}
            </p>
            {latestAttempt ? (
              <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
                最近提交时间：{formatTimestamp(latestAttempt.createdAt)} · 总分{' '}
                {Math.round(latestAttempt.evaluation.overallScore * 100)} / 100
              </p>
            ) : null}
          </article>

          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              当前卡点与动作
            </p>
            {weakPoints.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {weakPoints.map((point) => (
                  <span
                    className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                    key={point}
                  >
                    {point}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
                {studentTheme === 'junior'
                  ? '现在还没有明显卡点，先沿着这一关一步一步走。'
                  : '当前还没有明确卡点，可以先沿着阶段动作继续推进。'}
              </p>
            )}
            {recommendedActions.length > 0 ? (
              <div className="mt-4 space-y-2">
                {recommendedActions.map((action) => (
                  <p
                    className="rounded-[1rem] bg-[var(--claude-bg-000)] px-3 py-3 text-sm leading-6 text-[var(--claude-text-500)]"
                    key={action}
                  >
                    {action}
                  </p>
                ))}
              </div>
            ) : null}
          </article>
        </div>
      ) : null}

      <StudentTutorActionGrid
        cards={actionCardsForDisplay}
        description={
          studentTheme === 'junior'
            ? '如果不知道先点哪一个，就先点第一个大入口继续这一关。'
            : undefined
        }
        title={studentTheme === 'junior' ? '继续往前走' : undefined}
      />
    </section>
  );
}
