import Link from 'next/link';
import type { ReactNode } from 'react';
import LogoutButton from '@/components/LogoutButton';
import type { AppUser } from '@/lib/authTypes';
import { getPortalLabel } from '@/lib/userPreferences';
import AdminSectionNav from './AdminSectionNav';

interface AdminShellProps {
  children: ReactNode;
  currentUser: AppUser;
}

const QUICK_LINKS = [
  { href: '/student', label: '学习首页' },
  { href: '/studio', label: 'AI 工作台' },
  { href: '/profile', label: '个人资料' },
];

export default function AdminShell({
  children,
  currentUser,
}: AdminShellProps) {
  return (
    <main className="theme-shell-admin min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="claude-card overflow-hidden rounded-[2rem]">
          <div className="grid gap-6 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--claude-accent)]">
                Admin Center
              </p>
              <h1 className="mt-3 text-3xl font-semibold text-[var(--claude-text-100)]">
                后台管理中心
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--claude-text-300)]">
                已把账号、外观、模型和审计拆到独立分区；先在总览判断状态，再进入对应页面处理具体任务。
              </p>
            </div>
            <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 text-sm">
              <p className="font-semibold text-[var(--claude-text-100)]">
                {currentUser.displayName}
              </p>
              <p className="mt-1 text-xs text-[var(--claude-text-500)]">
                @{currentUser.username} · 默认入口：
                {getPortalLabel(currentUser.defaultPortal)}
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="claude-soft-card rounded-[2rem] p-4 lg:sticky lg:top-6 lg:self-start">
            <AdminSectionNav />
            <div className="mt-5 border-t border-[color:var(--claude-border)] pt-5">
              <p className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--claude-text-500)]">
                快速切换
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_LINKS.map((item) => (
                  <Link
                    className="claude-button-secondary rounded-full px-3 py-2 text-xs"
                    href={item.href}
                    key={item.href}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              <div className="mt-4">
                <LogoutButton label="退出后台" />
              </div>
            </div>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </main>
  );
}
