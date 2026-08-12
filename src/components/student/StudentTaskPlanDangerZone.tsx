'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLearningPlan } from '@/lib/useLearningPlan';

interface StudentTaskPlanDangerZoneProps {
  planId: string | null;
  planTitle: string | null;
}

export default function StudentTaskPlanDangerZone({
  planId,
  planTitle,
}: StudentTaskPlanDangerZoneProps) {
  const router = useRouter();
  const { deletePlan, isPlanBusy } = useLearningPlan();
  const [feedback, setFeedback] = useState('');

  if (!planId || !planTitle) {
    return null;
  }

  async function handleDeletePlan() {
    if (!planId || !planTitle) {
      return;
    }

    const confirmed = window.confirm(
      `确定要删除学习计划「${planTitle}」吗？相关阶段、测评和进度记录会一起删除。`,
    );
    if (!confirmed) {
      return;
    }

    try {
      setFeedback('');
      await deletePlan(planId);
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : '学习计划删除失败。');
    }
  }

  return (
    <section className="claude-card rounded-[1.8rem] p-5">
      <details>
        <summary className="cursor-pointer list-none">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                任务台管理
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                如果当前学习路线不合适，可以在这里删除后重新生成。
              </p>
            </div>
            <span className="claude-button-secondary w-fit rounded-full px-4 py-2 text-sm">
              展开管理
            </span>
          </div>
        </summary>

        <div className="mt-5 rounded-lg border border-[color:var(--claude-danger)] bg-[var(--claude-danger-soft)] p-4">
          <p className="text-sm font-semibold text-[var(--claude-danger)]">危险操作</p>
          <p className="mt-2 text-sm leading-6 text-[var(--claude-danger)]">
            删除「{planTitle}」后，当前阶段、测评和进度记录会一起移除。你仍然可以回到学习首页重新选择知识点生成新计划。
          </p>
          <button
            className="mt-4 rounded-lg border border-[color:var(--claude-danger)] bg-[var(--claude-bg-000)] px-4 py-2 text-sm font-semibold text-[var(--claude-danger)] transition-colors hover:bg-[var(--claude-danger-soft)] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPlanBusy}
            onClick={() => void handleDeletePlan()}
            type="button"
          >
            {isPlanBusy ? '正在删除...' : '删除学习计划'}
          </button>
        </div>

        {feedback ? (
          <p className="mt-3 text-sm leading-6 text-[var(--claude-danger)]" role="alert">{feedback}</p>
        ) : null}
      </details>
    </section>
  );
}
