'use client';

import AdminPortalFields from './AdminPortalFields';
import type { AdminUserEditor } from './adminUserEditor';
import LearnerAdminFields from './LearnerAdminFields';
import type {
  AppPortal,
  AppUserRole,
  GradeLevel,
  MathLearningStage,
} from '@/lib/authTypes';

interface AdminUserCardProps {
  currentUserId: string;
  isPending: boolean;
  onCanAccessStudioChange: (user: AdminUserEditor, value: boolean) => void;
  onDefaultPortalChange: (userId: string, value: AppPortal) => void;
  onDeleteUser: (userId: string) => void;
  onDisplayNameChange: (userId: string, value: string) => void;
  onGradeLevelChange: (userId: string, value: GradeLevel) => void;
  onMathStageChange: (user: AdminUserEditor, value: MathLearningStage) => void;
  onPasswordChange: (userId: string, value: string) => void;
  onRoleChange: (user: AdminUserEditor, value: AppUserRole) => void;
  onSaveUser: (user: AdminUserEditor) => void;
  onStatusChange: (userId: string, value: boolean) => void;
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

export default function AdminUserCard({
  currentUserId,
  isPending,
  onCanAccessStudioChange,
  onDefaultPortalChange,
  onDeleteUser,
  onDisplayNameChange,
  onGradeLevelChange,
  onMathStageChange,
  onPasswordChange,
  onRoleChange,
  onSaveUser,
  onStatusChange,
  user,
}: AdminUserCardProps) {
  return (
    <article className="claude-card rounded-[1.6rem] p-5">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr_auto]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
            用户信息
          </p>
          <input
            className="mt-2 w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
            onChange={(event) =>
              onDisplayNameChange(user.id, event.target.value)
            }
            value={user.draftDisplayName}
          />
          <p className="mt-2 text-sm text-[var(--claude-text-500)]">@{user.username}</p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
            角色与状态
          </p>
          <select
            className="mt-2 w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
            onChange={(event) =>
              onRoleChange(user, event.target.value as AppUserRole)
            }
            value={user.draftRole}
          >
            <option value="learner">学习用户</option>
            <option value="admin">管理员</option>
          </select>
          <label className="mt-3 flex items-center gap-2 text-sm text-[var(--claude-text-300)]">
            <input
              checked={user.draftIsActive}
              onChange={(event) =>
                onStatusChange(user.id, event.target.checked)
              }
              type="checkbox"
            />
            启用账号
          </label>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
            重置密码
          </p>
          <input
            className="mt-2 w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
            onChange={(event) =>
              onPasswordChange(user.id, event.target.value)
            }
            placeholder="留空则不修改"
            type="password"
            value={user.draftPassword}
          />
          <p className="mt-2 text-xs text-[var(--claude-text-500)]">
            最近登录：{formatLastLogin(user.lastLoginAt)}
          </p>
          <div className="mt-3">
            {user.draftRole === 'learner' ? (
              <LearnerAdminFields
                canAccessStudio={user.draftCanAccessStudio}
                defaultPortal={
                  user.draftDefaultPortal === 'studio' ? 'studio' : 'student'
                }
                gradeLevel={user.draftGradeLevel}
                mathStage={user.draftMathStage}
                onCanAccessStudioChange={(value) =>
                  onCanAccessStudioChange(user, value)
                }
                onDefaultPortalChange={(value) =>
                  onDefaultPortalChange(user.id, value)
                }
                onGradeLevelChange={(value) =>
                  onGradeLevelChange(user.id, value)
                }
                onMathStageChange={(value) =>
                  onMathStageChange(user, value)
                }
              />
            ) : (
              <AdminPortalFields
                defaultPortal={user.draftDefaultPortal}
                onDefaultPortalChange={(value) =>
                  onDefaultPortalChange(user.id, value)
                }
              />
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3">
          <button
            className="claude-button-primary rounded-2xl px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isPending}
            onClick={() => onSaveUser(user)}
            type="button"
          >
            保存
          </button>
          <button
            className="rounded-lg border border-[color:var(--claude-danger)] bg-[var(--claude-danger-soft)] px-4 py-3 text-sm text-[var(--claude-danger)] disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isPending || user.id === currentUserId}
            onClick={() => onDeleteUser(user.id)}
            type="button"
          >
            删除
          </button>
        </div>
      </div>
    </article>
  );
}
