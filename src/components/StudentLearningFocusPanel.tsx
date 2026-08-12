'use client';

import {
  getCurrentLearningPlanStage,
  getLearningPlanProgress,
  type LearningPlan,
  type LearningPlanStage,
} from '@/lib/learningPlan';
import {
  hasLearningMemory,
  type LearningMemory,
} from '@/lib/learningMemory';
import type { LongTaskKind } from '@/lib/longTaskProgress';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import LongTaskProgressNotice from './LongTaskProgressNotice';

interface StudentLearningFocusPanelProps {
  busyStartedAt?: number | null;
  busyTask?: LongTaskKind | null;
  disabled?: boolean;
  feedback?: string;
  memory: LearningMemory;
  onAdvanceStage: (stageId: string) => void;
  onCreatePlan: () => void;
  onKickoffStage: (stageId: string) => void;
  onOpenAssessment: (stageId: string) => void;
  onQuickCheckStage: (stageId: string) => void;
  onRefreshProgress: (stageId: string) => void;
  onStartStage: (stageId: string) => void;
  plan: LearningPlan | null;
  studentTheme?: StudentAgeTheme;
}

interface PrimaryAction {
  disabled?: boolean;
  label: string;
  onClick: () => void;
}

function statusLabel(status: LearningPlanStage['status'], isJunior: boolean) {
  switch (status) {
    case 'passed':
      return '已完成';
    case 'in_progress':
      return isJunior ? '闯关中' : '正在学';
    case 'available':
      return '可开始';
    default:
      return '先完成前面';
  }
}

function getMemoryFocus(memory: LearningMemory) {
  if (memory.weakPoints.length > 0) {
    return `今天先把「${memory.weakPoints[0]}」讲清楚。`;
  }

  if (memory.recentGoals.length > 0) {
    return `围绕「${memory.recentGoals[0]}」继续推进。`;
  }

  if (memory.masteredConcepts.length > 0) {
    return `在已会的「${memory.masteredConcepts[0]}」上往前走一步。`;
  }

  if (memory.currentLevel) {
    return `按你现在的水平来讲，不急着跳步骤。`;
  }

  return '先完成一轮导学，我会把下一步建议变得更准。';
}

function getStageNextStep(stage: LearningPlanStage, isJunior: boolean) {
  if (stage.studyActions.length > 0) {
    return stage.studyActions[0];
  }

  const firstObjective = stage.objectives[0]?.title;
  if (firstObjective) {
    return `先把「${firstObjective}」说清楚，再做一道小题确认。`;
  }

  return isJunior
    ? '先进入这一关，把最核心的想法听懂。'
    : '先进入导学，把本阶段的核心想法讲清楚。';
}

function getMemoryChips(memory: LearningMemory) {
  const chips: string[] = [];

  if (memory.currentLevel) {
    chips.push(`当前水平：${memory.currentLevel}`);
  }

  chips.push(
    ...memory.weakPoints.slice(0, 2).map((item) => `待巩固：${item}`),
    ...memory.masteredConcepts.slice(0, 2).map((item) => `已会：${item}`),
    ...memory.recentGoals.slice(0, 2).map((item) => `目标：${item}`),
    ...memory.preferredStyles.slice(0, 1).map((item) => `喜欢：${item}`),
  );

  return chips.slice(0, 5);
}

function buildPrimaryAction({
  canAdvance,
  isJunior,
  stage,
  onAdvanceStage,
  onKickoffStage,
  onStartStage,
}: {
  canAdvance: boolean;
  isJunior: boolean;
  onAdvanceStage: (stageId: string) => void;
  onKickoffStage: (stageId: string) => void;
  onStartStage: (stageId: string) => void;
  stage: LearningPlanStage;
}): PrimaryAction {
  if (canAdvance) {
    return {
      label: isJunior ? '进入下一关' : '进入下一阶段',
      onClick: () => onAdvanceStage(stage.id),
    };
  }

  if (stage.status === 'available') {
    return {
      label: isJunior ? '开始这一关' : '开始这一阶段',
      onClick: () => onStartStage(stage.id),
    };
  }

  if (stage.status === 'passed') {
    return {
      label: isJunior ? '回看这一关' : '回顾这一阶段',
      onClick: () => onKickoffStage(stage.id),
    };
  }

  if (stage.status === 'locked') {
    return {
      disabled: true,
      label: isJunior ? '先完成前一关' : '先完成前一阶段',
      onClick: () => {},
    };
  }

  return {
    label: isJunior ? '继续这一关' : '继续当前导学',
    onClick: () => onKickoffStage(stage.id),
  };
}

export default function StudentLearningFocusPanel({
  disabled,
  busyStartedAt = null,
  busyTask = null,
  feedback,
  memory,
  onAdvanceStage,
  onCreatePlan,
  onKickoffStage,
  onOpenAssessment,
  onQuickCheckStage,
  onRefreshProgress,
  onStartStage,
  plan,
  studentTheme = 'teen',
}: StudentLearningFocusPanelProps) {
  const isJunior = studentTheme === 'junior';
  const currentStage = getCurrentLearningPlanStage(plan);
  const progress = getLearningPlanProgress(plan);
  const memoryChips = getMemoryChips(memory);

  if (!plan || !currentStage) {
    return (
      <section className="claude-card w-full shrink-0 rounded-[1.75rem] p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--claude-accent)]">
          我现在该做什么？
        </p>
        <h2 className="mt-3 text-xl font-semibold text-[var(--claude-text-100)]">
          先定一个学习目标
        </h2>
        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
          不用写很长。选一个要学的知识点，或者告诉我现在卡在哪一步，我会直接带你开始。
        </p>
        <button
          className="claude-button-primary mt-5 w-full rounded-[1.2rem] px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
          disabled={disabled}
          onClick={onCreatePlan}
          type="button"
        >
          选知识点生成计划
        </button>
        <div className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <p className="text-xs font-semibold text-[var(--claude-text-500)]">开始后会发生什么</p>
          <p className="mt-2 text-sm leading-6 text-[var(--claude-text-300)]">
            我会先讲一小步，再给一道小题确认，不会让你一次填一大段。
          </p>
        </div>
        {busyTask && busyStartedAt ? (
          <LongTaskProgressNotice
            className="mt-4"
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

  const canAdvance =
    currentStage.latestAttempt?.result === 'pass' && currentStage.status !== 'passed';
  const primaryAction = buildPrimaryAction({
    canAdvance,
    isJunior,
    onAdvanceStage,
    onKickoffStage,
    onStartStage,
    stage: currentStage,
  });
  const showQuickCheck = currentStage.status !== 'passed' && !canAdvance;
  const showAssessment = Boolean(currentStage.latestAssessment);
  const showRefreshProgress = currentStage.status !== 'passed';

  return (
    <section className="claude-card w-full shrink-0 rounded-[1.75rem] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--claude-accent)]">
            现在只做一件事
          </p>
          <h2 className="mt-3 text-xl font-semibold text-[var(--claude-text-100)]">
            第 {currentStage.stageIndex + 1} {isJunior ? '关' : '阶段'}：{currentStage.title}
          </h2>
        </div>
        <span className="claude-accent-pill shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold">
          {progress.passedStages}/{progress.totalStages}
        </span>
      </div>

      <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
        {currentStage.description}
      </p>

      <div className="mt-4 rounded-lg border border-[color:var(--claude-border-strong)] bg-[var(--claude-accent-soft)] p-4">
        <p className="text-xs font-semibold text-[var(--claude-accent)]">下一步</p>
        <p className="mt-2 text-sm leading-6 text-[var(--claude-text-100)]">
          {getStageNextStep(currentStage, isJunior)}
        </p>
      </div>

      <div className="mt-4 grid gap-2">
        <button
          className="claude-button-primary rounded-[1.1rem] px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
          disabled={disabled || primaryAction.disabled}
          onClick={primaryAction.onClick}
          type="button"
        >
          {primaryAction.label}
        </button>
        {showQuickCheck ? (
          <button
            className="claude-button-secondary rounded-[1.1rem] px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            disabled={disabled}
            onClick={() => onQuickCheckStage(currentStage.id)}
            type="button"
          >
            {isJunior ? '来一道小闯关题' : '来一道小练习'}
          </button>
        ) : null}
      </div>

      <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
        {getMemoryFocus(memory)}
      </p>

      <details className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--claude-text-100)]">
          查看学习小地图
        </summary>

        <div className="mt-4 space-y-4">
          {hasLearningMemory(memory) && memoryChips.length > 0 ? (
            <div>
              <p className="text-xs font-semibold text-[var(--claude-text-500)]">
                我会参考这些学习记录
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {memoryChips.map((chip) => (
                  <span
                    className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                    key={chip}
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            {plan.stages.map((stage) => (
              <div
                className="flex items-center justify-between gap-3 rounded-[1rem] bg-[var(--claude-bg-000)] px-3 py-2"
                key={stage.id}
              >
                <p className="min-w-0 truncate text-sm text-[var(--claude-text-100)]">
                  第 {stage.stageIndex + 1} {isJunior ? '关' : '阶段'} · {stage.title}
                </p>
                <span className="shrink-0 text-xs text-[var(--claude-text-500)]">
                  {statusLabel(stage.status, isJunior)}
                </span>
              </div>
            ))}
          </div>

          <div className="grid gap-2">
            {showRefreshProgress ? (
              <button
                className="claude-button-secondary rounded-[1rem] px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                disabled={disabled}
                onClick={() => onRefreshProgress(currentStage.id)}
                type="button"
              >
                检查我学到哪了
              </button>
            ) : null}
            {showAssessment ? (
              <button
                className="claude-button-secondary rounded-[1rem] px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                disabled={disabled}
                onClick={() => onOpenAssessment(currentStage.id)}
                type="button"
              >
                打开正式测评
              </button>
            ) : null}
          </div>
        </div>
      </details>

      {busyTask && busyStartedAt ? (
        <LongTaskProgressNotice
          className="mt-4"
          startedAt={busyStartedAt}
          task={busyTask}
        />
      ) : null}

      {feedback ? (
        <p className="mt-4 text-sm leading-6 text-[var(--claude-danger)]">{feedback}</p>
      ) : null}
    </section>
  );
}
