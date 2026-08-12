'use client';

import {
  CHAT_TEACHING_MODE_OPTIONS,
  type ChatTeachingMode,
} from '@/lib/chatTeachingMode';

interface TeachingModePickerProps {
  disabled?: boolean;
  onChange: (mode: ChatTeachingMode) => void;
  value: ChatTeachingMode;
}

export default function TeachingModePicker({
  disabled,
  onChange,
  value,
}: TeachingModePickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-[var(--claude-text-500)]">教学模式</span>
      {CHAT_TEACHING_MODE_OPTIONS.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            className={[
              'teaching-mode-pill rounded-full border px-3 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50',
              isActive
                ? 'teaching-mode-pill-active border-[color:var(--claude-border-strong)] bg-[var(--claude-accent-soft)] text-[var(--claude-accent)]'
                : 'border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] text-[var(--claude-text-500)] hover:bg-[var(--claude-bg-200)]',
            ].join(' ')}
            disabled={disabled}
            key={option.value}
            onClick={() => onChange(option.value)}
            title={option.description}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
