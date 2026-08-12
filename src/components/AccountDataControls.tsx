'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

export default function AccountDataControls() {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();

  function deleteAccount() {
    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/profile', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmation }),
        });
        const payload = await response.json() as { error?: string };
        if (!response.ok) throw new Error(payload.error || '删除账号失败。');
        router.replace('/login');
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '删除账号失败。');
      }
    });
  }

  return (
    <section className="claude-card rounded-lg border border-[color:var(--claude-danger)] p-6">
      <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">数据与账号</h2>
      <p className="mt-2 text-sm leading-7 text-[var(--claude-text-500)]">
        删除后会清除账号、会话、附件解析内容、计划、诊断、测评、报告、长期记忆和工作流记录，且无法恢复。
      </p>
      <p className="mt-2 text-sm text-[var(--claude-text-500)]">
        处理范围与 AI 服务说明见 <Link className="underline" href="/privacy">隐私与 AI 使用说明</Link>。
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 text-sm text-[var(--claude-text-300)]">
          输入“删除我的账号”
          <input className="mt-2 min-h-11 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4" onChange={(event) => setConfirmation(event.target.value)} value={confirmation} />
        </label>
        <button className="min-h-11 self-end rounded-lg border border-[color:var(--claude-danger)] px-4 py-3 text-sm font-semibold text-[var(--claude-danger)] disabled:opacity-50" disabled={isPending || confirmation !== '删除我的账号'} onClick={deleteAccount} type="button">
          {isPending ? '正在删除...' : '永久删除账号'}
        </button>
      </div>
      {feedback ? <p className="mt-3 text-sm text-[var(--claude-danger)]" role="alert">{feedback}</p> : null}
    </section>
  );
}
