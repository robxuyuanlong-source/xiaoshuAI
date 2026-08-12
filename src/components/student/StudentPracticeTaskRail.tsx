import Link from 'next/link';
import type { StudentPracticeTask } from '@/lib/studentPractice';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';

interface StudentPracticeTaskRailProps {
  tasks: StudentPracticeTask[];
  studentTheme?: StudentAgeTheme;
}

export default function StudentPracticeTaskRail({
  tasks,
  studentTheme = 'teen',
}: StudentPracticeTaskRailProps) {
  const isJunior = studentTheme === 'junior';
  const displayTasks = isJunior
    ? tasks.map((task) => ({
        ...task,
        cta: formatJuniorTutorCopy(task.cta),
        description: formatJuniorTutorCopy(task.description),
        title: formatJuniorTutorCopy(task.title),
      }))
    : tasks;

  return (
    <div className="claude-card rounded-[2rem] p-6">
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '今天先练这些' : '今日练习建议'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {isJunior
          ? '就算你先不做正式检查，这里也会告诉你今天最值得先做的几步小练习。'
          : '即使你暂时不做测评，这里也会告诉你今天最值得优先完成的练习动作。'}
      </p>
      <div className="mt-6 space-y-4">
        {displayTasks.map((task) => (
          <article
            className="rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5"
            key={task.id}
          >
            <p className="text-lg font-semibold text-[var(--claude-text-100)]">
              {task.title}
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
              {task.description}
            </p>
            <Link
              className="claude-button-secondary mt-5 inline-flex rounded-full px-4 py-2 text-sm"
              href={task.href}
            >
              {task.cta}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
