'use client';

import type { LearningPlanDraft } from '@/lib/learningPlan';

interface LearningPlanDraftPreviewProps {
  draft: LearningPlanDraft;
  isBusy?: boolean;
  onBack?: () => void;
  onSave: () => void;
}

function formatEstimatedTime(minutes: number) {
  if (minutes >= 60) {
    const hours = Math.round((minutes / 60) * 10) / 10;
    return `${hours} 小时`;
  }

  return `${minutes} 分钟`;
}

export default function LearningPlanDraftPreview({
  draft,
  isBusy,
  onBack,
  onSave,
}: LearningPlanDraftPreviewProps) {
  return (
    <section className="rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--claude-accent)]">
            计划草案
          </p>
          <h3 className="mt-2 text-xl font-semibold text-[var(--claude-text-100)]">
            {draft.title}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {onBack ? (
            <button
              className="claude-button-secondary rounded-full px-4 py-2 text-sm"
              disabled={isBusy}
              onClick={onBack}
              type="button"
            >
              返回修改
            </button>
          ) : null}
          <button
            className="claude-button-primary rounded-full px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isBusy}
            onClick={onSave}
            type="button"
          >
            保存并开始
          </button>
        </div>
      </div>

      <p className="mt-4 rounded-[1.1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
        {draft.goal}
      </p>

      <div className="mt-4 space-y-3 lg:max-h-[54vh] lg:overflow-y-auto lg:pr-1">
        {draft.stages.map((stage, index) => (
          <article
            className="rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4"
            key={`${stage.title}-${index}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--claude-text-500)]">
                  第 {index + 1} 阶段
                </p>
                <h4 className="mt-1 text-base font-semibold text-[var(--claude-text-100)]">
                  {stage.title}
                </h4>
              </div>
              <span className="claude-pill rounded-full px-3 py-1 text-xs">
                约 {formatEstimatedTime(stage.estimatedMinutes)}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {stage.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {stage.objectives.map((objective) => (
                <span
                  className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                  key={objective.id}
                >
                  {objective.title}
                </span>
              ))}
            </div>
            {stage.studyActions.length > 0 ? (
              <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
                建议动作：{stage.studyActions.slice(0, 2).join('；')}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
