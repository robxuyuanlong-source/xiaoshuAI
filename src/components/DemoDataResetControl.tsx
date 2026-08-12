'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

export default function DemoDataResetControl() {
  const router = useRouter();
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();

  function resetDemoData() {
    if (!window.confirm('恢复后会覆盖 Demo 账号当前学习记录，确定继续吗？')) return;

    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/demo/reset', { method: 'POST' });
        const payload = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(payload.error || '恢复演示数据失败。');
        setFeedback('已恢复完整的卷积神经网络学习旅程。');
        router.push('/student');
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '恢复演示数据失败。');
      }
    });
  }

  return (
    <section className="claude-soft-card rounded-lg p-5">
      <h2 className="text-lg font-semibold text-[var(--claude-text-100)]">比赛演示数据</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
        一键重建 CNN 目标、诊断、三阶段计划、导学记录、练习、测评、记忆和个人报告。
      </p>
      <button
        className="claude-button-secondary mt-4 min-h-11 rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        onClick={resetDemoData}
        type="button"
      >
        {isPending ? '正在恢复...' : '恢复 CNN 标准演示'}
      </button>
      {feedback ? <p className="mt-3 text-sm text-[var(--claude-text-500)]" role="status">{feedback}</p> : null}
    </section>
  );
}
