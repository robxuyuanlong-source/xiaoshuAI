'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentReviewChecklistItem } from '@/lib/studentPortal';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';
import StudentEmptyState from './StudentEmptyState';

interface StudentReviewChecklistProps {
  items: StudentReviewChecklistItem[];
  studentTheme?: StudentAgeTheme;
}

function getPriorityLabel(priority: StudentReviewChecklistItem['priority']) {
  switch (priority) {
    case 'high':
      return '高优先级';
    case 'medium':
      return '本轮建议';
    default:
      return '可安排复习';
  }
}

function getSourceLabel(source: StudentReviewChecklistItem['source']) {
  switch (source) {
    case 'assessment':
      return '来自最近测评';
    case 'progress':
      return '来自阶段反馈';
    default:
      return '来自之前学习记录';
  }
}

export default function StudentReviewChecklist({
  items,
  studentTheme = 'teen',
}: StudentReviewChecklistProps) {
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';
  const router = useRouter();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [localItems, setLocalItems] = useState(items);

  useEffect(() => {
    setLocalItems(items);
  }, [items]);

  async function updateItemStatus(
    itemKey: string,
    status: 'active' | 'completed',
  ) {
    setPendingKey(`${itemKey}:${status}`);
    setErrorMessage('');

    try {
      const response = await fetch('/api/student-review-items', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemKey,
          status,
        }),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(payload.error || '复习项状态更新失败。');
      }

      setLocalItems((currentItems) =>
        currentItems.map((item) =>
          item.itemKey === itemKey
            ? {
                ...item,
                status,
                statusUpdatedAt: status === 'completed' ? Date.now() : null,
              }
            : item,
        ),
      );
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '复习项状态更新失败。');
    } finally {
      setPendingKey(null);
    }
  }

  const activeItems = localItems.filter((item) => item.status !== 'completed');
  const completedItems = localItems.filter((item) => item.status === 'completed');
  const todayCount = activeItems.filter((item) => item.reviewSchedule === '今天回看').length;
  const shortTermCount = activeItems.filter((item) => item.reviewSchedule === '24 小时内').length;

  return (
    <section className={isSenior ? 'student-content-section' : 'claude-card rounded-[2rem] p-6'}>
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '待回看清单' : '待复习清单'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {isJunior
          ? '先把最近小检查、关卡反馈和长期还不稳的地方整理成一份小清单，帮助你知道下一步先回看哪里。'
          : '先把最近测评、阶段反馈和长期薄弱点汇总成一份可执行的复习单，帮助你知道下一步先回看哪里。'}
      </p>
      {activeItems.length > 0 ? (
        <div className="mt-4 rounded-[1.2rem] bg-[var(--claude-bg-100)] px-4 py-3 text-sm text-[var(--claude-text-500)]">
          {isJunior
            ? `回看建议：今天先处理 ${todayCount} 项，24 小时内再回看 ${shortTermCount} 项，其他内容这周慢慢补。`
            : `复习节奏建议：今天先处理 ${todayCount} 项，24 小时内再回看 ${shortTermCount} 项，其余内容按本周节奏逐步复盘。`}
        </div>
      ) : null}

      {errorMessage ? (
        <p className="mt-4 text-sm leading-6 text-[var(--claude-danger)]" role="alert">{errorMessage}</p>
      ) : null}

      {activeItems.length > 0 ? (
        <div className="mt-6 space-y-4">
          {activeItems.map((item) => (
            <article
              className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
              key={item.id}
            >
              <div className="flex flex-wrap gap-2">
                <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                  {getPriorityLabel(item.priority)}
                </span>
                <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                  {getSourceLabel(item.source)}
                </span>
                <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                  {item.reviewSchedule}
                </span>
                <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                  错因：{item.causeTag}
                </span>
              </div>
              <p className="mt-3 text-base font-semibold text-[var(--claude-text-100)]">
                {isJunior ? formatJuniorTutorCopy(item.title) : item.title}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
                {isJunior ? formatJuniorTutorCopy(item.detail) : item.detail}
              </p>
              <Link
                className="claude-button-secondary mt-4 inline-flex rounded-full px-4 py-2 text-sm"
                href={item.href}
              >
                {isJunior ? formatJuniorTutorCopy(item.actionLabel) : item.actionLabel}
              </Link>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="claude-button-secondary rounded-full px-4 py-2 text-sm"
                  disabled={pendingKey === `${item.itemKey}:active`}
                  onClick={() => void updateItemStatus(item.itemKey, 'active')}
                  type="button"
                >
                  {isJunior ? '先留着' : '继续保留'}
                </button>
                <button
                  className="claude-button-secondary rounded-full px-4 py-2 text-sm"
                  disabled={pendingKey === `${item.itemKey}:completed`}
                  onClick={() => void updateItemStatus(item.itemKey, 'completed')}
                  type="button"
                >
                  {isJunior ? '我已经会了' : '标记完成'}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <StudentEmptyState
          actionHref="/student/practice?focus=assessment&source=report"
          actionLabel={isJunior ? '去做小检查' : '发起阶段测评'}
          description={isJunior
            ? '现在还没有明确的待回看项。完成一次小检查后，系统会重新整理需要回看的内容。'
            : '当前没有明确的待复习项。完成阶段测评后，系统会根据证据重新提炼复习重点。'}
          title={isJunior ? '待回看清单已清空' : '待复习清单已清空'}
        />
      )}

      {completedItems.length > 0 ? (
        <div className="mt-6">
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            {isJunior ? '已经完成的回看项' : '已完成的复习项'}
          </p>
          <div className="mt-4 space-y-4">
            {completedItems.map((item) => (
              <article
                className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 opacity-80"
                key={item.id}
              >
                <p className="text-base font-semibold text-[var(--claude-text-100)]">
                  {isJunior ? formatJuniorTutorCopy(item.title) : item.title}
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                  {isJunior
                    ? '已经记成会了；如果后面又卡住了，还可以放回待回看里。'
                    : '已标记完成；如果你后面又卡住了，可以恢复到待复习里。'}
                </p>
                <button
                  className="claude-button-secondary mt-4 rounded-full px-4 py-2 text-sm"
                  disabled={pendingKey === `${item.itemKey}:active`}
                  onClick={() => void updateItemStatus(item.itemKey, 'active')}
                  type="button"
                >
                  {isJunior ? '放回待回看' : '恢复到待复习'}
                </button>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
