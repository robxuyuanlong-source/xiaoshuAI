'use client';

import {
  getChatTeachingModeDescription,
  getChatTeachingModeLabel,
  type ChatTeachingMode,
} from '@/lib/chatTeachingMode';

interface TeachingModeStatusProps {
  mode: ChatTeachingMode;
}

export default function TeachingModeStatus({ mode }: TeachingModeStatusProps) {
  return (
    <div className="teaching-mode-status rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--claude-text-500)]">
        当前教学模式
      </p>
      <p className="mt-1 text-sm font-semibold text-[var(--claude-text-100)]">
        {getChatTeachingModeLabel(mode)}
      </p>
      <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">
        {getChatTeachingModeDescription(mode)}
      </p>
    </div>
  );
}
