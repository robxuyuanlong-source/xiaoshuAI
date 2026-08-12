'use client';

import {
  getLearningMemorySections,
  hasLearningMemory,
  type LearningMemory,
} from '@/lib/learningMemory';

interface LearningMemoryPanelProps {
  disabled?: boolean;
  isRefreshing?: boolean;
  memory: LearningMemory;
  onClear: () => void;
}

function formatUpdatedAt(timestamp: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

export default function LearningMemoryPanel({
  disabled,
  isRefreshing,
  memory,
  onClear,
}: LearningMemoryPanelProps) {
  const sections = getLearningMemorySections(memory);

  return (
    <section className="claude-card w-full shrink-0 rounded-[1.75rem] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">长期记忆</p>
          <p className="mt-1 text-xs text-[var(--claude-text-500)]">
            服务端保存你的学习状态与偏好
          </p>
        </div>
        <button
          className="claude-button-secondary rounded-full px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          disabled={disabled || isRefreshing || !hasLearningMemory(memory)}
          onClick={onClear}
          type="button"
        >
          清空
        </button>
      </div>

      <div className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex rounded-full bg-[var(--claude-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--claude-accent)]">
            {isRefreshing ? '更新中' : '已启用'}
          </span>
          <span className="text-[11px] text-[var(--claude-text-500)]">
            {formatUpdatedAt(memory.updatedAt)}
          </span>
        </div>

        {sections.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
            现在还没有沉淀出稳定记忆。继续对话后，系统会逐步记录你的水平、常见薄弱点和偏好讲法。
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {sections.map((section) => (
              <div key={section.label}>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                  {section.label}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {section.items.map((item) => (
                    <span
                      className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                      key={`${section.label}-${item}`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
