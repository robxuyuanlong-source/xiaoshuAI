import type { ReactNode } from 'react';

interface AdminPageHeaderProps {
  badge?: string;
  children?: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}

export default function AdminPageHeader({
  badge,
  children,
  description,
  eyebrow,
  title,
}: AdminPageHeaderProps) {
  return (
    <section className="claude-card rounded-[2rem] p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
            {eyebrow}
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-[var(--claude-text-100)]">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
            {description}
          </p>
        </div>
        {badge ? (
          <span className="claude-accent-pill inline-flex rounded-full px-3 py-1 text-xs">
            {badge}
          </span>
        ) : null}
      </div>
      {children ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}
