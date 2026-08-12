'use client';

import { useLogoutAction } from '@/lib/useLogoutAction';

interface LogoutButtonProps {
  className?: string;
  errorClassName?: string;
  label?: string;
}

export default function LogoutButton({
  className = '',
  errorClassName = 'text-xs text-[var(--claude-danger)]',
  label = '退出登录',
}: LogoutButtonProps) {
  const { error, isPending, logout } = useLogoutAction();

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        className={[
          'claude-button-secondary rounded-full px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50',
          className,
        ].join(' ')}
        disabled={isPending}
        onClick={logout}
        type="button"
      >
        {label}
      </button>
      {error ? <p className={errorClassName}>{error}</p> : null}
    </div>
  );
}
