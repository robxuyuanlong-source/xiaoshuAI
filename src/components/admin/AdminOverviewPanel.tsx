import Link from 'next/link';
import type { AppUser } from '@/lib/authTypes';
import { getPortalLabel } from '@/lib/userPreferences';

interface AdminOverviewPanelProps {
  currentUser: AppUser;
  users: AppUser[];
}

function formatRecentLoginCount(users: AppUser[]) {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return users.filter(
    (user) => user.lastLoginAt !== null && user.lastLoginAt >= sevenDaysAgo,
  ).length;
}

export default function AdminOverviewPanel({
  currentUser,
  users,
}: AdminOverviewPanelProps) {
  const learnerCount = users.filter((user) => user.role === 'learner').length;
  const activeAdminCount = users.filter(
    (user) => user.role === 'admin' && user.isActive,
  ).length;
  const studioEnabledCount = users.filter(
    (user) => user.role === 'learner' && user.canAccessStudio,
  ).length;
  const recentLoginCount = formatRecentLoginCount(users);
  const quickLinks = [
    {
      description: '用管理员身份直接查看学生首页当前对普通用户展示的内容。',
      href: '/student',
      label: '打开学习首页',
    },
    {
      description: '继续使用聊天工作台、交互画布和长期记忆链路。',
      href: '/studio',
      label: '打开 AI 工作台',
    },
    {
      description: '修改当前管理员自己的显示名和密码，并查看学习计划与长期记忆。',
      href: '/profile',
      label: '打开个人资料',
    },
  ];

  return (
    <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="claude-card rounded-[2rem] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
              Admin Overview
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]">
              先看系统状态，再做管理动作
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
              当前管理员：{currentUser.displayName}。默认登录入口是
              {getPortalLabel(currentUser.defaultPortal)}
              ，所以你登录后不一定非要落到后台；如果想改，到「用户与权限」里编辑自己的账号即可。
            </p>
          </div>
          <span className="claude-accent-pill inline-flex rounded-full px-3 py-1 text-xs">
            最近 7 天活跃 {recentLoginCount}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              总账号数
            </p>
            <p className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
              {users.length}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              管理员和学习用户都汇总在这里。
            </p>
          </article>
          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              学习用户
            </p>
            <p className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
              {learnerCount}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              当前可进入自学工作台或 AI 工作台的学习账号。
            </p>
          </article>
          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              活跃管理员
            </p>
            <p className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
              {activeAdminCount}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              至少保留一个启用中的管理员，避免后台失控。
            </p>
          </article>
          <article className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              开通工作台
            </p>
            <p className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
              {studioEnabledCount}
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              已开放旧 AI 工作台入口的学习用户数量。
            </p>
          </article>
        </div>
      </div>

      <div className="claude-soft-card rounded-[2rem] p-6">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">快捷入口</p>
        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
          后台不应该是单向死胡同。这里把管理员最常切换的入口直接摆出来。
        </p>
        <div className="mt-5 space-y-3">
          {quickLinks.map((item) => (
            <Link
              className="block rounded-[1.3rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-4 transition-colors hover:bg-[var(--claude-bg-100)]"
              href={item.href}
              key={item.href}
            >
              <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                {item.label}
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                {item.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
