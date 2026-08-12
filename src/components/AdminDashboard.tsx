'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import AdminCreateUserPanel from './admin/AdminCreateUserPanel';
import AdminUserListPanel from './admin/AdminUserListPanel';
import {
  type AdminUserEditor,
  toAdminUserEditor,
} from './admin/adminUserEditor';
import type {
  AppUser,
  AppUserRole,
  MathLearningStage,
} from '@/lib/authTypes';
import { isGradeLevelCompatible } from '@/lib/userPreferences';

interface AdminDashboardProps {
  currentUser: AppUser;
  initialUsers: AppUser[];
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === 'object' &&
    'error' in payload &&
    typeof payload.error === 'string'
  ) {
    return payload.error;
  }

  return fallback;
}

export default function AdminDashboard({
  currentUser,
  initialUsers,
}: AdminDashboardProps) {
  const router = useRouter();
  const [users, setUsers] = useState(() => initialUsers.map(toAdminUserEditor));
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AppUserRole>('learner');
  const [canAccessStudio, setCanAccessStudio] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();

  const activeAdmins = users.filter(
    (user) => user.draftRole === 'admin' && user.draftIsActive,
  ).length;

  function updateEditor(userId: string, changes: Partial<AdminUserEditor>) {
    setUsers((current) =>
      current.map((user) => (user.id === userId ? { ...user, ...changes } : user)),
    );
  }

  function handleDraftRoleChange(user: AdminUserEditor, nextRole: AppUserRole) {
    updateEditor(user.id, {
      draftCanAccessStudio:
        nextRole === 'admin' ? true : user.draftCanAccessStudio,
      draftDefaultPortal:
        nextRole === 'admin'
          ? user.draftDefaultPortal === 'admin'
            ? 'admin'
            : user.draftDefaultPortal
          : user.draftDefaultPortal === 'admin'
            ? 'student'
            : user.draftDefaultPortal,
      draftRole: nextRole,
    });
  }

  function handleDraftMathStageChange(
    user: AdminUserEditor,
    nextMathStage: MathLearningStage,
  ) {
    updateEditor(user.id, {
      draftGradeLevel: isGradeLevelCompatible(nextMathStage, user.draftGradeLevel)
        ? user.draftGradeLevel
        : null,
      draftMathStage: nextMathStage,
    });
  }

  function handleDraftStudioAccessChange(
    user: AdminUserEditor,
    nextValue: boolean,
  ) {
    updateEditor(user.id, {
      draftCanAccessStudio: nextValue,
      draftDefaultPortal:
        nextValue || user.draftDefaultPortal !== 'studio'
          ? user.draftDefaultPortal
          : 'student',
    });
  }

  function refreshAdminState() {
    router.refresh();
  }

  function handleCreateUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/admin/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            canAccessStudio,
            displayName,
            password,
            role,
            username,
          }),
        });
        const payload = (await response.json()) as { user?: AppUser };

        if (!response.ok || !payload.user) {
          throw new Error(getErrorMessage(payload, '创建用户失败。'));
        }

        const createdUser = payload.user;
        setUsers((current) => [toAdminUserEditor(createdUser), ...current]);
        setDisplayName('');
        setUsername('');
        setPassword('');
        setRole('learner');
        setCanAccessStudio(false);
        setFeedback('用户已创建。');
        refreshAdminState();
      } catch (createError) {
        setFeedback(
          createError instanceof Error ? createError.message : '创建用户失败。',
        );
      }
    });
  }

  function handleSaveUser(user: AdminUserEditor) {
    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch(`/api/admin/users/${user.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            canAccessStudio: user.draftCanAccessStudio,
            defaultPortal: user.draftDefaultPortal,
            displayName: user.draftDisplayName,
            gradeLevel: user.draftGradeLevel,
            isActive: user.draftIsActive,
            mathStage: user.draftMathStage,
            password: user.draftPassword || undefined,
            role: user.draftRole,
          }),
        });
        const payload = (await response.json()) as { user?: AppUser };

        if (!response.ok || !payload.user) {
          throw new Error(getErrorMessage(payload, '保存用户失败。'));
        }

        const savedUser = payload.user;
        setUsers((current) =>
          current.map((item) =>
            item.id === user.id ? toAdminUserEditor(savedUser) : item,
          ),
        );
        setFeedback(`已保存 ${savedUser.displayName}。`);
        refreshAdminState();
      } catch (saveError) {
        setFeedback(saveError instanceof Error ? saveError.message : '保存用户失败。');
      }
    });
  }

  function handleDeleteUser(userId: string) {
    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch(`/api/admin/users/${userId}`, {
          method: 'DELETE',
        });
        const payload = (await response.json()) as { ok?: boolean };

        if (!response.ok) {
          throw new Error(getErrorMessage(payload, '删除用户失败。'));
        }

        setUsers((current) => current.filter((user) => user.id !== userId));
        setFeedback('用户已删除。');
        refreshAdminState();
      } catch (deleteError) {
        setFeedback(
          deleteError instanceof Error ? deleteError.message : '删除用户失败。',
        );
      }
    });
  }

  return (
    <div className="space-y-6">
      <AdminCreateUserPanel
        activeAdmins={activeAdmins}
        canAccessStudio={canAccessStudio}
        displayName={displayName}
        isPending={isPending}
        onCanAccessStudioChange={setCanAccessStudio}
        onDisplayNameChange={setDisplayName}
        onPasswordChange={setPassword}
        onRoleChange={(nextRole) => {
          setRole(nextRole);
          if (nextRole === 'admin') {
            setCanAccessStudio(true);
          }
        }}
        onSubmit={handleCreateUser}
        onUsernameChange={setUsername}
        password={password}
        role={role}
        username={username}
      />

      <AdminUserListPanel
        currentUserId={currentUser.id}
        feedback={feedback}
        isPending={isPending}
        onCanAccessStudioChange={handleDraftStudioAccessChange}
        onDefaultPortalChange={(userId, value) =>
          updateEditor(userId, { draftDefaultPortal: value })
        }
        onDeleteUser={handleDeleteUser}
        onDisplayNameChange={(userId, value) =>
          updateEditor(userId, { draftDisplayName: value })
        }
        onGradeLevelChange={(userId, value) =>
          updateEditor(userId, { draftGradeLevel: value })
        }
        onMathStageChange={handleDraftMathStageChange}
        onPasswordChange={(userId, value) =>
          updateEditor(userId, { draftPassword: value })
        }
        onRoleChange={handleDraftRoleChange}
        onSaveUser={handleSaveUser}
        onStatusChange={(userId, value) =>
          updateEditor(userId, { draftIsActive: value })
        }
        users={users}
      />
    </div>
  );
}
