'use client';

import type { AdminUserEditor } from './adminUserEditor';
import {
  getGradeLevelLabel,
  getMathStageLabel,
  getPortalLabel,
} from '@/lib/userPreferences';

interface AdminUserListItemProps {
  onEdit: (userId: string) => void;
  user: AdminUserEditor;
}

function formatLastLogin(timestamp: number | null) {
  if (!timestamp) {
    return '从未登录';
  }

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

export default function AdminUserListItem({
  onEdit,
  user,
}: AdminUserListItemProps) {
  return (
    <article className="claude-card rounded-[1.4rem] p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-base font-semibold text-[var(--claude-text-100)]">
              {user.displayName}
            </p>
            <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
              {user.role === 'admin' ? '管理员' : '学习用户'}
            </span>
            <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
              {user.isActive ? '启用中' : '已禁用'}
            </span>
          </div>
          <p className="mt-2 text-sm text-[var(--claude-text-500)]">
            @{user.username}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
              默认入口：{getPortalLabel(user.defaultPortal)}
            </span>
            {user.role === 'learner' ? (
              <>
                <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                  {user.canAccessStudio ? '已开通工作台' : '未开通工作台'}
                </span>
                <span className="claude-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                  {getMathStageLabel(user.mathStage)} / {getGradeLevelLabel(user.gradeLevel)}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-[180px] flex-col items-start gap-3 lg:items-end">
          <p className="text-xs text-[var(--claude-text-500)]">
            最近登录：{formatLastLogin(user.lastLoginAt)}
          </p>
          <button
            className="claude-button-secondary rounded-full px-4 py-2 text-sm"
            onClick={() => onEdit(user.id)}
            type="button"
          >
            编辑用户
          </button>
        </div>
      </div>
    </article>
  );
}
