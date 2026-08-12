import type { ReactNode } from 'react';

interface StudentDashboardHeroProps {
  actions?: ReactNode;
  badge?: string;
  description: string;
  eyebrow: string;
  footer?: ReactNode;
  spotlightDescription: string;
  spotlightLabel: string;
  spotlightTitle: string;
  title: string;
}

interface StudentHeroMetricProps {
  detail?: string;
  label: string;
  value: string;
}

export default function StudentDashboardHero({
  actions,
  badge,
  description,
  eyebrow,
  footer,
  spotlightDescription,
  spotlightLabel,
  spotlightTitle,
  title,
}: StudentDashboardHeroProps) {
  return (
    <section className="student-hero-surface claude-card rounded-[2.3rem] p-6 sm:p-8">
      <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--claude-accent)]">
            {eyebrow}
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--claude-text-100)] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--claude-text-300)] sm:text-base">
            {description}
          </p>
          {badge ? (
            <div className="student-hero-badge mt-5 inline-flex rounded-full bg-[var(--claude-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--claude-accent)]">
              {badge}
            </div>
          ) : null}
          {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
        </div>

        <div className="student-hero-spotlight max-w-xl xl:w-[320px] xl:max-w-[320px]">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--claude-text-500)]">
            {spotlightLabel}
          </p>
          <p className="mt-3 text-lg font-semibold text-[var(--claude-text-100)]">
            {spotlightTitle}
          </p>
          <p className="mt-3 text-sm leading-7 text-[var(--claude-text-300)]">
            {spotlightDescription}
          </p>
        </div>
      </div>

      {footer ? (
        <div className="relative mt-6 border-t border-[color:var(--claude-border)] pt-5">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

export function StudentHeroMetric({
  detail,
  label,
  value,
}: StudentHeroMetricProps) {
  return (
    <div className="student-hero-metric">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--claude-text-500)]">
        {label}
      </p>
      <p className="mt-3 text-xl font-semibold text-[var(--claude-text-100)]">
        {value}
      </p>
      {detail ? (
        <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
          {detail}
        </p>
      ) : null}
    </div>
  );
}
