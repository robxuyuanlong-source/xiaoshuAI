'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  getAuthRequestErrorMessage,
  requireSuccessfulAuthResponse,
} from '@/lib/authResponse';

interface LoginFormProps {
  needsSetup: boolean;
  nextPath?: string | null;
}

export default function LoginForm({ needsSetup, nextPath }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState<'account' | 'demo' | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPendingAction('account');

    startTransition(async () => {
      try {
        setError('');
        const response = await fetch(
          mode === 'login' ? '/api/auth/login' : '/api/auth/register',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              displayName,
              username,
              password,
              adultConfirmed,
            }),
          },
        );

        const fallbackMessage = mode === 'login' ? '登录失败。' : '注册失败。';
        await requireSuccessfulAuthResponse(response, fallbackMessage);

        router.replace(nextPath || '/');
        router.refresh();
      } catch (submitError) {
        const fallbackMessage = mode === 'login' ? '登录失败。' : '注册失败。';
        setError(getAuthRequestErrorMessage(submitError, fallbackMessage));
      } finally {
        setPendingAction(null);
      }
    });
  }

  function handleDemoLogin() {
    setPendingAction('demo');
    startTransition(async () => {
      try {
        setError('');
        const response = await fetch('/api/auth/demo', { method: 'POST' });
        await requireSuccessfulAuthResponse(response, 'Demo 账号登录失败。');
        router.replace('/student');
        router.refresh();
      } catch (demoError) {
        setError(getAuthRequestErrorMessage(demoError, 'Demo 账号登录失败。'));
      } finally {
        setPendingAction(null);
      }
    });
  }

  return (
    <form aria-busy={isPending} className="space-y-5" onSubmit={handleSubmit}>
      <div aria-label="账号操作" className="inline-flex rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-1" role="group">
        <button
          aria-pressed={mode === 'login'}
          className={[
            'rounded-lg px-4 py-2 text-sm transition-colors',
            mode === 'login'
              ? 'bg-[var(--claude-bg-000)] font-semibold text-[var(--claude-text-100)]'
              : 'text-[var(--claude-text-500)]',
          ].join(' ')}
          onClick={() => {
            setMode('login');
            setError('');
          }}
          type="button"
        >
          登录
        </button>
        <button
          aria-pressed={mode === 'register'}
          className={[
            'rounded-lg px-4 py-2 text-sm transition-colors',
            mode === 'register'
              ? 'bg-[var(--claude-bg-000)] font-semibold text-[var(--claude-text-100)]'
              : 'text-[var(--claude-text-500)]',
          ].join(' ')}
          onClick={() => {
            setMode('register');
            setError('');
          }}
          type="button"
        >
          注册
        </button>
      </div>

      {mode === 'register' ? (
        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="displayName">
            显示名
          </label>
          <input
            className="w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3"
            id="displayName"
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="例如：小林"
            autoComplete="name"
            required
            value={displayName}
          />
        </div>
      ) : null}
      <div>
        <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="username">
          用户名
        </label>
        <input
          aria-describedby={error ? 'auth-error' : undefined}
          className="w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3"
          id="username"
          autoComplete="username"
          onChange={(event) => setUsername(event.target.value)}
          placeholder="例如：alice"
          value={username}
          required
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="password">
          密码
        </label>
        <input
          aria-describedby={error ? 'auth-error' : undefined}
          className="w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3"
          id="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="输入密码"
          type="password"
          value={password}
          required
        />
      </div>
      {mode === 'register' ? (
        <label className="flex min-h-11 items-start gap-3 rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-3 text-sm leading-6 text-[var(--claude-text-300)]">
          <input
            checked={adultConfirmed}
            className="mt-1 h-4 w-4"
            onChange={(event) => setAdultConfirmed(event.target.checked)}
            required
            type="checkbox"
          />
          <span>
            我确认已年满 18 周岁，并同意
            <Link className="mx-1 text-[var(--claude-accent)] underline" href="/privacy">
              隐私与 AI 使用说明
            </Link>
            。
          </span>
        </label>
      ) : null}
      {error ? <p className="text-sm text-[var(--claude-danger)]" id="auth-error" role="alert">{error}</p> : null}
      <button
        className="claude-button-primary w-full rounded-lg px-4 py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-70"
        disabled={isPending || (mode === 'register' && !adultConfirmed)}
        type="submit"
      >
        {pendingAction === 'account'
          ? mode === 'login'
            ? '登录中...'
            : '注册中...'
          : mode === 'login'
            ? '登录成人自学系统'
            : '注册并开始自学'}
      </button>
      <div aria-hidden="true" className="flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--claude-border)]" />
        <span className="text-xs text-[var(--claude-text-500)]">或</span>
        <span className="h-px flex-1 bg-[var(--claude-border)]" />
      </div>
      <button
        className="claude-button-secondary min-h-11 w-full rounded-lg px-4 py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        onClick={handleDemoLogin}
        type="button"
      >
        {pendingAction === 'demo' ? '正在登录 Demo 账号...' : '使用 Demo 账号进入'}
      </button>
      <p className="text-sm text-[var(--claude-text-500)]">
        {mode === 'login'
          ? '已有账号可直接登录。'
          : '本参赛版本仅面向年满 18 周岁的成人自学者。'}
      </p>
      {nextPath ? (
        <p className="text-sm text-[var(--claude-text-500)]">
          登录成功后将继续进入 <span className="font-medium">{nextPath}</span>
        </p>
      ) : null}
      {needsSetup ? (
        <p className="text-sm text-[var(--claude-text-500)]">
          系统还没有管理员。
          <Link className="ml-1 text-[var(--claude-accent)] underline" href="/setup/admin">
            前往初始化后台管理员
          </Link>
        </p>
      ) : null}
    </form>
  );
}
