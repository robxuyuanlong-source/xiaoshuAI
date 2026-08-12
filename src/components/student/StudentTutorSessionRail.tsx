import Link from 'next/link';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentTutorRelatedSessionCard } from '@/lib/studentTutorCards';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';

interface StudentTutorSessionRailProps {
  sessions: StudentTutorRelatedSessionCard[];
  studentTheme?: StudentAgeTheme;
}

function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

export default function StudentTutorSessionRail({
  sessions,
  studentTheme = 'teen',
}: StudentTutorSessionRailProps) {
  if (sessions.length === 0) {
    return null;
  }

  const displaySessions =
    studentTheme === 'junior'
      ? sessions.map((session) => ({
          ...session,
          badge:
            session.badge === '当前阶段'
              ? '这一关'
              : formatJuniorTutorCopy(session.badge),
          preview: formatJuniorTutorCopy(session.preview),
          title: formatJuniorTutorCopy(session.title),
        }))
      : sessions;

  return (
    <section className="claude-card rounded-[1.8rem] p-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            {studentTheme === 'junior' ? '相关学习脚印' : '相关学习记录'}
          </p>
          <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
            {studentTheme === 'junior'
              ? '先把和这一关、卡点或目标最接近的小脚印放在前面，方便你点回去继续。'
              : '先把和当前阶段、卡点或目标最接近的记录放在前面，方便你切回去复盘。'}
          </p>
        </div>
        <span className="text-xs text-[var(--claude-text-500)]">
          共 {displaySessions.length} 条快捷入口
        </span>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-4 md:grid-cols-2">
        {displaySessions.map((session) => (
          <Link
            className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 transition-colors hover:bg-[var(--claude-bg-000)]"
            href={session.href}
            key={session.id}
          >
            <span className="claude-pill inline-flex rounded-full px-3 py-1 text-[11px] font-semibold">
              {session.badge}
            </span>
            <p className="mt-3 text-sm font-semibold text-[var(--claude-text-100)]">
              {session.title}
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {session.preview}
            </p>
            <p className="mt-4 text-xs text-[var(--claude-text-500)]">
              {formatTimestamp(session.updatedAt)}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
