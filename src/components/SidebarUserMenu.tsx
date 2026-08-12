'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { AppUser } from '@/lib/authTypes';
import { useLogoutAction } from '@/lib/useLogoutAction';

interface SidebarUserMenuProps {
  compact?: boolean;
  showStudioLink?: boolean;
  user: AppUser;
}

function getUserBadge(user: AppUser) {
  return user.role === 'admin' ? '管理员' : '学习用户';
}

function getUserInitial(user: AppUser) {
  return user.displayName.trim().charAt(0).toUpperCase() || user.username.charAt(0).toUpperCase();
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d={expanded ? 'm7 14 5-5 5 5' : 'm7 10 5 5 5-5'}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 12.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Zm-6 6.3c0-3 2.7-5.3 6-5.3s6 2.4 6 5.3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function StudentIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.5 8.7 12 5l7.5 3.7L12 12.5 4.5 8.7Zm2.2 1.8v4.2c0 1.2 2.4 2.7 5.3 2.7s5.3-1.5 5.3-2.7v-4.2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function WorkspaceIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.8 6.8A1.8 1.8 0 0 1 6.6 5h10.8a1.8 1.8 0 0 1 1.8 1.8v10.4a1.8 1.8 0 0 1-1.8 1.8H6.6a1.8 1.8 0 0 1-1.8-1.8Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path d="M8 9h8M8 12h5M8 15h7" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function AdminIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.8 7.4h14.4M7.2 4.8v4.8m9.6-4.8v4.8M6.4 9.6h11.2v8a1.6 1.6 0 0 1-1.6 1.6H8a1.6 1.6 0 0 1-1.6-1.6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M10 6H7.8A1.8 1.8 0 0 0 6 7.8v8.4A1.8 1.8 0 0 0 7.8 18H10m4.2-8.5L18 12m0 0-3.8 2.5M18 12h-8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function MenuLink({
  href,
  icon,
  label,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <Link
      className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm text-[var(--claude-text-300)] transition-colors hover:bg-[var(--claude-bg-200)] hover:text-[var(--claude-text-100)]"
      href={href}
      onClick={onClick}
    >
      <span className="text-[var(--claude-text-500)]">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

export default function SidebarUserMenu({
  compact,
  showStudioLink = true,
  user,
}: SidebarUserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const badge = getUserBadge(user);
  const { error, isPending, logout } = useLogoutAction({
    onSuccess: () => setIsOpen(false),
  });

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      {isOpen ? (
        <div
          className={[
            'claude-card absolute bottom-full z-30 mb-3 rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-3 shadow-[var(--claude-shadow)]',
            compact ? 'left-full ml-3 w-[270px]' : 'left-0 w-full',
          ].join(' ')}
        >
          <div className="px-3 pb-3 pt-2">
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">
              {user.displayName}
            </p>
            <p className="mt-1 text-xs text-[var(--claude-text-500)]">@{user.username}</p>
          </div>

          <div className="space-y-1">
            <MenuLink
              href="/student"
              icon={<StudentIcon />}
              label={user.role === 'admin' ? '自学工作台' : '学习首页'}
              onClick={() => setIsOpen(false)}
            />
            {showStudioLink && (user.role === 'admin' || user.canAccessStudio) ? (
              <MenuLink
                href="/studio"
                icon={<WorkspaceIcon />}
                label="AI 工作台"
                onClick={() => setIsOpen(false)}
              />
            ) : null}
            <MenuLink href="/profile" icon={<ProfileIcon />} label="个人资料" onClick={() => setIsOpen(false)} />
            {user.role === 'admin' ? (
              <MenuLink href="/admin" icon={<AdminIcon />} label="后台管理" onClick={() => setIsOpen(false)} />
            ) : null}
          </div>

          <div className="mx-3 my-3 border-t border-[color:var(--claude-border)]" />

          <button
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-[var(--claude-text-300)] transition-colors hover:bg-[var(--claude-danger-soft)] hover:text-[var(--claude-danger)] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending}
            onClick={logout}
            type="button"
          >
            <span className="text-[var(--claude-text-500)]">
              <LogoutIcon />
            </span>
            <span>退出登录</span>
          </button>

          {error ? (
            <p className="px-3 pb-2 pt-3 text-xs text-[var(--claude-danger)]">{error}</p>
          ) : null}
        </div>
      ) : null}

      {compact ? (
        <button
          aria-expanded={isOpen}
          aria-label="打开账号菜单"
          className="claude-button-secondary flex h-11 w-11 items-center justify-center rounded-2xl"
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--claude-text-100)] text-sm font-semibold text-white">
            {getUserInitial(user)}
          </span>
        </button>
      ) : (
        <button
          aria-expanded={isOpen}
          className="w-full rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3 text-left transition-colors hover:bg-[var(--claude-bg-000)]"
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--claude-text-100)] text-sm font-semibold text-white">
              {getUserInitial(user)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--claude-text-100)]">
                {user.displayName}
              </p>
              <p className="mt-0.5 truncate text-xs text-[var(--claude-text-500)]">
                {badge}
              </p>
            </div>
            <span className="text-[var(--claude-text-500)]">
              <ChevronIcon expanded={isOpen} />
            </span>
          </div>
        </button>
      )}
    </div>
  );
}
