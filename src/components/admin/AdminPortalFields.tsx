'use client';

import type { AppPortal } from '@/lib/authTypes';
import {
  ADMIN_PORTAL_OPTIONS,
  getPortalLabel,
} from '@/lib/userPreferences';

interface AdminPortalFieldsProps {
  defaultPortal: AppPortal;
  onDefaultPortalChange: (value: AppPortal) => void;
}

export default function AdminPortalFields({
  defaultPortal,
  onDefaultPortalChange,
}: AdminPortalFieldsProps) {
  return (
    <div className="space-y-3">
      <select
        className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
        onChange={(event) =>
          onDefaultPortalChange(event.target.value as AppPortal)
        }
        value={defaultPortal}
      >
        {ADMIN_PORTAL_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            默认入口：{option.label}
          </option>
        ))}
      </select>

      <p className="text-xs leading-5 text-[var(--claude-text-500)]">
        当前管理员登录后默认进入：{getPortalLabel(defaultPortal)}。
        如果你更常用自学工作台或 AI 工作台，可以直接在这里切换。
      </p>
    </div>
  );
}
