'use client';

import Link from 'next/link';
import type { AppUser } from '@/lib/authTypes';
import { useLogoutAction } from '@/lib/useLogoutAction';

interface UserSessionControlsProps {
  showStudioLink?: boolean;
  user: AppUser;
}

export default function UserSessionControls({
  showStudioLink = true,
  user,
}: UserSessionControlsProps) {
  const { error, isPending, logout } = useLogoutAction();

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">
          {user.displayName}
        </p>
        <p className="text-xs text-[var(--claude-text-500)]">@{user.username}</p>
      </div>
      {user.role === 'admin' ? (
        <Link
          className="claude-button-secondary shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm"
          href="/admin"
        >
          后台
        </Link>
      ) : null}
      <Link
        className="claude-button-secondary shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm"
        href="/student"
      >
        {user.role === 'admin' ? '自学工作台' : '学习首页'}
      </Link>
      {showStudioLink && (user.role === 'admin' || user.canAccessStudio) ? (
        <Link
          className="claude-button-secondary shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm"
          href="/studio"
        >
          工作台
        </Link>
      ) : null}
      <Link
        className="claude-button-secondary shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm"
        href="/profile"
      >
        资料
      </Link>
      <button
        className="claude-button-secondary shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        disabled={isPending}
        onClick={logout}
        type="button"
      >
        退出
      </button>
      {error ? (
        <p className="hidden text-xs text-[var(--claude-danger)] xl:block">{error}</p>
      ) : null}
    </div>
  );
}
