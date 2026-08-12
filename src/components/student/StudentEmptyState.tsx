import Link from 'next/link';

interface StudentEmptyStateProps {
  actionHref?: string;
  actionLabel?: string;
  description: string;
  title: string;
}

/**
 * Keeps empty learning sections informative without introducing another card.
 * An optional action must lead to the most direct way to create the missing data.
 */
export default function StudentEmptyState({
  actionHref,
  actionLabel,
  description,
  title,
}: StudentEmptyStateProps) {
  return (
    <div className="student-empty-state mt-6" role="status">
      <p className="text-base font-semibold text-[var(--claude-text-100)]">{title}</p>
      <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--claude-text-500)]">
        {description}
      </p>
      {actionHref && actionLabel ? (
        <Link className="claude-button-secondary mt-4 inline-flex items-center rounded-lg px-4 py-2 text-sm" href={actionHref}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
