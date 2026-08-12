'use client';

import Link from 'next/link';

interface AppErrorStateProps {
  description?: string;
  reset: () => void;
  title?: string;
}

/** Gives route errors one recovery action and a predictable way back home. */
export default function AppErrorState({
  description = '当前页面没有加载成功，已保存的数据不会受影响。请重试一次。',
  reset,
  title = '页面暂时无法加载',
}: AppErrorStateProps) {
  return (
    <main className="theme-shell-student flex min-h-screen items-center justify-center px-4 py-10">
      <section aria-labelledby="app-error-title" className="claude-card w-full max-w-lg rounded-lg p-6 text-center" role="alert">
        <p className="text-xs font-semibold uppercase text-[var(--claude-accent)]">加载失败</p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]" id="app-error-title">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">{description}</p>
        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="claude-button-primary rounded-lg px-5 py-3 text-sm font-semibold" onClick={reset} type="button">
            重新加载
          </button>
          <Link className="claude-button-secondary inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm" href="/">
            返回首页
          </Link>
        </div>
      </section>
    </main>
  );
}
