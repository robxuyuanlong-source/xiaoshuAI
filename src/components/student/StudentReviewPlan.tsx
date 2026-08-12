import Link from 'next/link';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentReviewPlanBlock } from '@/lib/studentPortal';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';

interface StudentReviewPlanProps {
  blocks: StudentReviewPlanBlock[];
  studentTheme?: StudentAgeTheme;
}

export default function StudentReviewPlan({
  blocks,
  studentTheme = 'teen',
}: StudentReviewPlanProps) {
  if (blocks.length === 0) {
    return null;
  }

  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';

  return (
    <section className={isSenior ? 'student-content-section' : 'claude-card rounded-[2rem] p-6'}>
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '回看安排建议' : '复习安排建议'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {isJunior
          ? '把要回看的内容拆成“今天先做 / 接下来几天 / 这周再看”，一次不要看到太多。'
          : '把待复习项按“今天先处理 / 接下来几天 / 本周回看”拆成更容易执行的小块，避免一次看到太多内容。'}
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {blocks.map((block) => (
          <article
            className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
            key={block.id}
          >
            <p className="text-base font-semibold text-[var(--claude-text-100)]">
              {isJunior ? formatJuniorTutorCopy(block.title) : block.title}
            </p>
            <p className="mt-2 text-xs text-[var(--claude-text-500)]">
              {isJunior
                ? `建议留出 ${block.estimatedMinutes} 分钟 · ${block.items.length} 项`
                : `建议预留 ${block.estimatedMinutes} 分钟 · ${block.items.length} 项`}
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {isJunior ? formatJuniorTutorCopy(block.description) : block.description}
            </p>
            <div className="mt-4 space-y-3">
              {block.items.map((item) => (
                <div
                  className="border-t border-[color:var(--claude-border)] py-3"
                  key={item.id}
                >
                  <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                    {isJunior ? formatJuniorTutorCopy(item.title) : item.title}
                  </p>
                  <p className="mt-2 text-xs text-[var(--claude-text-500)]">
                    错因：{item.causeTag} · {item.reviewSchedule}
                  </p>
                  <Link
                    className="claude-button-secondary mt-3 inline-flex rounded-full px-3 py-2 text-xs"
                    href={item.href}
                  >
                    {isJunior ? formatJuniorTutorCopy(item.actionLabel) : item.actionLabel}
                  </Link>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
