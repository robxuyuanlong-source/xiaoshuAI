import Link from 'next/link';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentReviewActionStep } from '@/lib/studentPortal';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';

interface StudentReviewActionStepsProps {
  steps: StudentReviewActionStep[];
  studentTheme?: StudentAgeTheme;
}

export default function StudentReviewActionSteps({
  steps,
  studentTheme = 'teen',
}: StudentReviewActionStepsProps) {
  if (steps.length === 0) {
    return null;
  }

  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';

  return (
    <section className={isSenior ? 'student-content-section' : 'claude-card rounded-[2rem] p-6'}>
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '今天先这样回看' : '今日先这样复习'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {isJunior
          ? '如果你只想快一点往前走，就先按这 2 到 3 步做，不要在很多卡点之间来回跳。'
          : '如果你只想快速推进，先按这 2 到 3 步执行，避免在多个卡点之间来回切换。'}
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {steps.map((step, index) => (
          <article
            className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
            key={step.id}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              第 {index + 1} 步
            </p>
            <p className="mt-3 text-base font-semibold text-[var(--claude-text-100)]">
              {isJunior ? formatJuniorTutorCopy(step.title) : step.title}
            </p>
            <p className="mt-2 text-xs text-[var(--claude-text-500)]">
              {isJunior
                ? `建议留出 ${step.estimatedMinutes} 分钟`
                : `建议预留 ${step.estimatedMinutes} 分钟`}
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
              {isJunior ? formatJuniorTutorCopy(step.detail) : step.detail}
            </p>
            <Link
              className="claude-button-secondary mt-4 inline-flex rounded-full px-4 py-2 text-sm"
              href={step.href}
            >
              {isJunior ? formatJuniorTutorCopy(step.actionLabel) : step.actionLabel}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
