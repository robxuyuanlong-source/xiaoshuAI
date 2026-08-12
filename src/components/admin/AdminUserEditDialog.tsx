'use client';

import AdminUserCard from './AdminUserCard';
import type { AdminUserEditor } from './adminUserEditor';
import type {
  AppPortal,
  AppUserRole,
  GradeLevel,
  MathLearningStage,
} from '@/lib/authTypes';

interface AdminUserEditDialogProps {
  currentUserId: string;
  isOpen: boolean;
  isPending: boolean;
  onCanAccessStudioChange: (user: AdminUserEditor, value: boolean) => void;
  onClose: () => void;
  onDefaultPortalChange: (userId: string, value: AppPortal) => void;
  onDeleteUser: (userId: string) => void;
  onDisplayNameChange: (userId: string, value: string) => void;
  onGradeLevelChange: (userId: string, value: GradeLevel) => void;
  onMathStageChange: (user: AdminUserEditor, value: MathLearningStage) => void;
  onPasswordChange: (userId: string, value: string) => void;
  onRoleChange: (user: AdminUserEditor, value: AppUserRole) => void;
  onSaveUser: (user: AdminUserEditor) => void;
  onStatusChange: (userId: string, value: boolean) => void;
  user: AdminUserEditor | null;
}

export default function AdminUserEditDialog({
  currentUserId,
  isOpen,
  isPending,
  onCanAccessStudioChange,
  onClose,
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
}: AdminUserEditDialogProps) {
  if (!isOpen || !user) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[var(--ui-overlay)] px-4 py-6"
      onClick={onClose}
    >
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto">
        <div
          className="mb-4 flex items-center justify-between gap-4"
          onClick={(event) => event.stopPropagation()}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-white/80">
              Editing User
            </p>
            <p className="mt-2 text-lg font-semibold text-white">
              {user.displayName}（@{user.username}）
            </p>
          </div>
          <button
            className="claude-button-secondary rounded-full px-4 py-2 text-sm"
            onClick={onClose}
            type="button"
          >
            关闭
          </button>
        </div>
        <div onClick={(event) => event.stopPropagation()}>
          <AdminUserCard
            currentUserId={currentUserId}
            isPending={isPending}
            onCanAccessStudioChange={onCanAccessStudioChange}
            onDefaultPortalChange={onDefaultPortalChange}
            onDeleteUser={onDeleteUser}
            onDisplayNameChange={onDisplayNameChange}
            onGradeLevelChange={onGradeLevelChange}
            onMathStageChange={onMathStageChange}
            onPasswordChange={onPasswordChange}
            onRoleChange={onRoleChange}
            onSaveUser={onSaveUser}
            onStatusChange={onStatusChange}
            user={user}
          />
        </div>
      </div>
    </div>
  );
}
