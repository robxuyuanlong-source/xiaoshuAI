import Link from 'next/link';
import type { StudentTutorActionCard } from '@/lib/studentTutorCards';

interface StudentTutorActionGridProps {
  cards: StudentTutorActionCard[];
  description?: string;
  title?: string;
}

export default function StudentTutorActionGrid({
  cards,
  description = '把最值得立即切回去的导学入口集中到这里，减少来回找入口的时间。',
  title = '快速进入',
}: StudentTutorActionGridProps) {
  if (cards.length === 0) {
    return null;
  }

  return (
    <section className="mt-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--claude-text-500)]">
        {title}
      </p>
      <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">{description}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 transition-colors hover:bg-[var(--claude-bg-000)]"
            href={card.href}
            key={card.id}
          >
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">
              {card.title}
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {card.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
