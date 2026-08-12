'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

export default function SetupAdminForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        setError('');
        const response = await fetch('/api/auth/setup-admin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ displayName, username, password }),
        });

        const payload = (await response.json()) as { error?: string };
        if (!response.ok) {
          throw new Error(payload.error || '管理员初始化失败。');
        }

        router.replace('/admin');
        router.refresh();
      } catch (submitError) {
        setError(
          submitError instanceof Error ? submitError.message : '管理员初始化失败。',
        );
      }
    });
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div>
        <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="displayName">
          显示名
        </label>
        <input
          className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          id="displayName"
          onChange={(event) => setDisplayName(event.target.value)}
          placeholder="例如：系统管理员"
          value={displayName}
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="username">
          管理员用户名
        </label>
        <input
          className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          id="username"
          onChange={(event) => setUsername(event.target.value)}
          placeholder="例如：admin"
          value={username}
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="password">
          管理员密码
        </label>
        <input
          className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          id="password"
          onChange={(event) => setPassword(event.target.value)}
          placeholder="至少 8 位"
          type="password"
          value={password}
        />
      </div>
      {error ? <p className="text-sm text-[var(--claude-danger)]">{error}</p> : null}
      <button
        className="claude-button-primary w-full rounded-2xl px-4 py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-70"
        disabled={isPending}
        type="submit"
      >
        {isPending ? '初始化中...' : '创建第一个管理员'}
      </button>
    </form>
  );
}
