'use client';

import {
  getCurrentLearningPlanStage,
  getLearningPlanProgress,
  type LearningPlan,
} from '@/lib/learningPlan';
import type { LongTaskKind } from '@/lib/longTaskProgress';
import AiBoundaryNotice from './AiBoundaryNotice';
import LongTaskProgressNotice from './LongTaskProgressNotice';

interface LearningPlanPanelProps {
  busyStartedAt?: number | null;
  busyTask?: LongTaskKind | null;
  disabled?: boolean;
  feedback?: string;
  onAdvanceStage?: (stageId: string) => void;
  onCreatePlan?: () => void;
  onDeletePlan?: () => void;
  onGenerateAssessment?: (stageId: string) => void;
  onKickoffStage?: (stageId: string) => void;
  onOpenAssessment?: (stageId: string) => void;
  onQuickCheckStage?: (stageId: string) => void;
  onRefreshProgress?: (stageId: string) => void;
  onStartStage?: (stageId: string) => void;
  plan: LearningPlan | null;
}

function statusLabel(status: string) {
  switch (status) {
    case 'passed':
      return '已通过';
    case 'in_progress':
      return '学习中';
    case 'available':
      return '待开始';
    default:
      return '未解锁';
  }
}

export default function LearningPlanPanel({
  busyStartedAt = null,
  busyTask = null,
  disabled,
  feedback,
  onAdvanceStage,
  onCreatePlan,
  onDeletePlan,
  onGenerateAssessment,
  onKickoffStage,
  onOpenAssessment,
  onQuickCheckStage,
  onRefreshProgress,
  onStartStage,
  plan,
}: LearningPlanPanelProps) {
  const currentStage = getCurrentLearningPlanStage(plan);
  const progress = getLearningPlanProgress(plan);

  if (!plan || !currentStage) {
    return (
      <section className="claude-card shrink-0 rounded-[1.75rem] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">学习计划</p>
            <p className="mt-1 text-xs text-[var(--claude-text-500)]">
              让 AI 按阶段为你规划、教学和测评
            </p>
          </div>
          <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
            未创建
          </span>
        </div>
        <p className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
          先输入学习目标、时间安排和当前水平，系统会生成分阶段计划，并在每个阶段结束时为你出题测评。
        </p>
        <button
          className="claude-button-primary mt-4 w-full rounded-[1.2rem] px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
          disabled={disabled}
          onClick={onCreatePlan}
          type="button"
        >
          创建学习计划
        </button>
        {busyTask && busyStartedAt ? (
          <LongTaskProgressNotice
            className="mt-3"
            startedAt={busyStartedAt}
            task={busyTask}
          />
        ) : null}
        {feedback ? (
          <p className="mt-3 text-sm leading-6 text-[var(--claude-danger)]">{feedback}</p>
        ) : null}
      </section>
    );
  }

  const latestAttempt = currentStage.latestAttempt;
  const latestProgressNote = currentStage.latestProgressNote;
  const canAdvance = latestAttempt?.result === 'pass' && currentStage.status !== 'passed';

  return (
    <section className="claude-card w-full shrink-0 rounded-[1.75rem] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">当前学习计划</p>
          <h2 className="mt-2 text-lg font-semibold text-[var(--claude-text-100)]">
            {plan.title}
          </h2>
          <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
            {plan.goal}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
            {progress.passedStages}/{progress.totalStages}
          </span>
          <button
            className="claude-button-secondary rounded-full px-3 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            disabled={disabled}
            onClick={onCreatePlan}
            type="button"
          >
            新建计划
          </button>
          {onDeletePlan ? (
            <button
              className="rounded-full border border-[color:var(--claude-danger)] bg-[var(--claude-danger-soft)] px-3 py-1 text-xs font-semibold text-[var(--claude-danger)] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              onClick={onDeletePlan}
              type="button"
            >
              删除计划
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              当前阶段
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--claude-text-100)]">
              第 {currentStage.stageIndex + 1} 阶段 · {currentStage.title}
            </p>
          </div>
          <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
            {statusLabel(currentStage.status)}
          </span>
        </div>

        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
          {currentStage.description}
        </p>

        {currentStage.prerequisites.length > 0 ? (
          <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
            前置知识：{currentStage.prerequisites.join('；')}
          </p>
        ) : null}

        {currentStage.studyActions.length > 0 ? (
          <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
            建议从这里开始：{currentStage.studyActions.join('；')}
          </p>
        ) : null}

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

        {latestAttempt ? (
          <div className="mt-4 rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              最近测评
            </p>
            <p className="mt-2 text-sm text-[var(--claude-text-100)]">
              结果：{latestAttempt.result === 'pass' ? '通过' : latestAttempt.result === 'review' ? '待巩固' : '未通过'}
            </p>
            <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">
              {latestAttempt.evaluation.summary}
            </p>
          </div>
        ) : null}

        {latestProgressNote ? (
          <div className="mt-4 rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              阶段进度判断
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              {latestProgressNote.summary}
            </p>
            {latestProgressNote.weakPoints.length > 0 ? (
              <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
                当前卡点：{latestProgressNote.weakPoints.join('；')}
              </p>
            ) : null}
            {latestProgressNote.recommendedNextActions.length > 0 ? (
              <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
                建议动作：{latestProgressNote.recommendedNextActions.join('；')}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 grid gap-2">
          {currentStage.status !== 'in_progress' && currentStage.status !== 'passed' ? (
            <button
              className="claude-button-secondary rounded-[1rem] px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              onClick={() => onStartStage?.(currentStage.id)}
              type="button"
            >
              开始并进入导学
            </button>
          ) : null}
          {currentStage.status === 'in_progress' ? (
            <button
              className="claude-button-secondary rounded-[1rem] px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              onClick={() => onKickoffStage?.(currentStage.id)}
              type="button"
            >
              进入本阶段导学
            </button>
          ) : null}
          {currentStage.status !== 'passed' ? (
            <button
              className="claude-button-primary rounded-[1rem] px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              disabled={disabled}
              onClick={() => onQuickCheckStage?.(currentStage.id)}
              type="button"
            >
              来一道快速自检
            </button>
          ) : null}
          {currentStage.status !== 'passed' ? (
            <button
              className="claude-button-secondary rounded-[1rem] px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              onClick={() => onRefreshProgress?.(currentStage.id)}
              type="button"
            >
              刷新阶段进度
            </button>
          ) : null}
          {currentStage.latestAssessment ? (
            <button
              className="claude-button-secondary rounded-[1rem] px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              onClick={() => onOpenAssessment?.(currentStage.id)}
              type="button"
            >
              {latestAttempt ? '继续正式测评' : '打开正式测评'}
            </button>
          ) : null}
          {currentStage.status !== 'passed' ? (
            <button
              className="claude-button-secondary rounded-[1rem] px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              onClick={() => onGenerateAssessment?.(currentStage.id)}
              type="button"
            >
              {currentStage.latestAssessment ? '重新生成正式测评' : '生成正式测评'}
            </button>
          ) : null}
          {canAdvance ? (
            <button
              className="claude-button-primary rounded-[1rem] px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              disabled={disabled}
              onClick={() => onAdvanceStage?.(currentStage.id)}
              type="button"
            >
              进入下一阶段
            </button>
          ) : null}
        </div>

        {busyTask && busyStartedAt ? (
          <LongTaskProgressNotice
            className="mt-4"
            startedAt={busyStartedAt}
            task={busyTask}
          />
        ) : null}
      </div>

      <div className="mt-4 space-y-2">
        {plan.stages.map((stage) => (
          <div
            className="flex items-center justify-between rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-3 py-2"
            key={stage.id}
          >
            <div className="min-w-0">
              <p className="truncate text-sm text-[var(--claude-text-100)]">
                {stage.stageIndex + 1}. {stage.title}
              </p>
            </div>
            <span className="text-xs text-[var(--claude-text-500)]">
              {statusLabel(stage.status)}
            </span>
          </div>
        ))}
      </div>
      <AiBoundaryNotice className="mt-4" scene="plan" withPrivacyLink={false} />
      {feedback ? (
        <p className="mt-4 text-sm leading-6 text-[var(--claude-danger)]">{feedback}</p>
      ) : null}
    </section>
  );
}
