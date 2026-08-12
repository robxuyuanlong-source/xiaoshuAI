import Link from 'next/link';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import LogoutButton from '../LogoutButton';

type StudentPortalActiveId = 'activate' | 'home' | 'report' | 'tasks';

interface StudentPortalNavProps {
  active: StudentPortalActiveId;
  studentTheme?: StudentAgeTheme;
}

const ACTIVE_COPY = {
  activate: '输入授权码开通会员权益，继续使用 AI 答疑、学习计划和工作台能力。',
  home: '先看今天下一步，做完一小段再继续。',
  report: '回看阶段证据、薄弱点和下一步动作，并直接返回对应学习入口。',
  tasks: '把导学、练习和学习报告收拢成一张任务台，打开就知道今天先做什么。',
} as const satisfies Record<StudentPortalActiveId, string>;

const ITEMS = [
  { id: 'home', href: '/student', label: '学习首页' },
  { id: 'tasks', href: '/student/tasks', label: '学习任务' },
  { id: 'report', href: '/student/report', label: '个人报告' },
  { id: 'activate', href: '/student/activate', label: '会员开通' },
] as const;

export default function StudentPortalNav({
  active,
  studentTheme = 'teen',
}: StudentPortalNavProps) {
  const activeLabel = ITEMS.find((item) => item.id === active)?.label ?? '自学工作台';
  // 成人自学版只保留面向学习者本人的文案，不出现代理人或监护人口吻。
  const activeCopy =
    studentTheme === 'senior'
      ? {
          activate: '管理学习权益，确保导学、计划和练习能力可持续使用。',
          home: '聚焦今天最重要的学习目标，减少无效切换。',
          report: '查看阶段趋势、薄弱点证据和下一步建议。',
          tasks: '集中处理导学、练习、复盘和进度信息。',
        }[active]
      : ACTIVE_COPY[active];

  return (
    <section className="student-nav-shell claude-card px-5 py-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[var(--claude-accent)]">
            Adult Learning Console
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">
              {activeLabel}
            </p>
            <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
              当前页面
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
            {activeCopy}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {ITEMS.map((item) => (
            <Link
              className={[
                'student-nav-link rounded-full px-4 py-2 text-sm transition-colors',
                active === item.id
                  ? 'student-nav-link-active'
                  : 'claude-button-secondary',
              ].join(' ')}
              href={item.href}
              key={item.id}
            >
              {item.label}
            </Link>
          ))}
          <Link
            className="student-nav-link claude-button-secondary rounded-full px-4 py-2 text-sm"
            href="/profile"
          >
            个人资料
          </Link>
          <LogoutButton />
        </div>
      </div>
    </section>
  );
}
