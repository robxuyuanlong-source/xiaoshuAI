'use client';

import type { AppUserRole } from '@/lib/authTypes';

interface AdminCreateUserPanelProps {
  activeAdmins: number;
  canAccessStudio: boolean;
  displayName: string;
  isPending: boolean;
  onCanAccessStudioChange: (value: boolean) => void;
  onDisplayNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRoleChange: (value: AppUserRole) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onUsernameChange: (value: string) => void;
  password: string;
  role: AppUserRole;
  username: string;
}

export default function AdminCreateUserPanel({
  activeAdmins,
  canAccessStudio,
  displayName,
  isPending,
  onCanAccessStudioChange,
  onDisplayNameChange,
  onPasswordChange,
  onRoleChange,
  onSubmit,
  onUsernameChange,
  password,
  role,
  username,
}: AdminCreateUserPanelProps) {
  return (
    <section className="claude-card rounded-[2rem] p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">新增用户</h2>
          <p className="mt-1 text-sm text-[var(--claude-text-500)]">
            后台建号时先明确入口和权限：学习用户默认进入自学工作台，管理员默认进入后台，后续均可调整。
          </p>
        </div>
        <span className="claude-accent-pill inline-flex rounded-full px-3 py-1 text-xs">
          活跃管理员 {activeAdmins}
        </span>
      </div>

      <form className="mt-5 grid gap-4 lg:grid-cols-4" onSubmit={onSubmit}>
        <input
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => onDisplayNameChange(event.target.value)}
          placeholder="显示名"
          value={displayName}
        />
        <input
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => onUsernameChange(event.target.value)}
          placeholder="用户名"
          value={username}
        />
        <input
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => onPasswordChange(event.target.value)}
          placeholder="初始密码"
          type="password"
          value={password}
        />
        <div className="flex gap-3">
          <select
            className="flex-1 rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
            onChange={(event) => onRoleChange(event.target.value as AppUserRole)}
            value={role}
          >
            <option value="learner">学习用户</option>
            <option value="admin">管理员</option>
          </select>
          <button
            className="claude-button-primary rounded-2xl px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isPending}
            type="submit"
          >
            创建
          </button>
        </div>
      </form>
      {role === 'learner' ? (
        <label className="mt-4 flex items-center gap-2 text-sm text-[var(--claude-text-300)]">
          <input
            checked={canAccessStudio}
            onChange={(event) => onCanAccessStudioChange(event.target.checked)}
            type="checkbox"
          />
          创建后立即允许进入 AI 工作台
        </label>
      ) : null}
    </section>
  );
}
