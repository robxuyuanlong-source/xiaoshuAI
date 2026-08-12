'use client';

import { useEffect, useState } from 'react';
import {
  describeLongTaskProgress,
  type LongTaskKind,
} from '@/lib/longTaskProgress';

interface LongTaskProgressNoticeProps {
  cancelLabel?: string;
  className?: string;
  /** 只有能真正中断的任务才传；不传就不显示中断按钮，避免给出假的控制权。 */
  onCancel?: () => void;
  /** 任务开始时间戳。由调用方持有，组件重挂载也不会把计时清零。 */
  startedAt: number;
  task: LongTaskKind;
}

/** 计时刷新间隔。文案精度只到秒，半秒一跳足够让进度条看起来在动。 */
const TICK_MS = 500;

/**
 * 长任务等待提示。三处大模型调用（计划生成、测评出题、测评评分）和聊天流式等待共用，
 * 保证「系统在做什么、等了多久、卡住了能做什么」这三件事在任何界面上都说得一样。
 */
export default function LongTaskProgressNotice({
  cancelLabel = '停止等待',
  className = '',
  onCancel,
  startedAt,
  task,
}: LongTaskProgressNoticeProps) {
  // 只把「现在几点」放进 state，已等待时长由渲染时相减得出。
  // 这样 startedAt 变化（流式回答每收到内容就重置一次）不需要在 effect 里同步 setState。
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const progress = describeLongTaskProgress({ elapsedMs: now - startedAt, task });
  if (!progress.hint) {
    return null;
  }

  return (
    <section
      aria-live="polite"
      className={[
        'rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4',
        className,
      ]
        .join(' ')
        .trim()}
      role="status"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">{progress.label}</p>
        <p className="text-xs text-[var(--claude-text-500)]">{progress.elapsedLabel}</p>
      </div>

      {progress.percent === null ? null : (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--claude-bg-000)]">
          <div
            className="h-full rounded-full bg-[var(--claude-accent)] transition-[width] duration-500"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      )}

      <p
        className={[
          'mt-3 text-xs leading-5',
          progress.isStalled ? 'text-[var(--claude-danger)]' : 'text-[var(--claude-text-500)]',
        ].join(' ')}
      >
        {progress.hint}
      </p>

      {onCancel ? (
        <button
          className="claude-button-secondary mt-3 rounded-full px-3 py-1.5 text-xs"
          onClick={onCancel}
          type="button"
        >
          {cancelLabel}
        </button>
      ) : null}
    </section>
  );
}
