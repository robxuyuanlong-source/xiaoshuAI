'use client';

import { useMemo, useState } from 'react';
import AdminUserEditDialog from './AdminUserEditDialog';
import AdminUserListItem from './AdminUserListItem';
import type { AdminUserEditor } from './adminUserEditor';
import {
  filterAdminUsers,
  paginateAdminUsers,
  type AdminUserPortalFilter,
  type AdminUserRoleFilter,
  type AdminUserStatusFilter,
  type AdminUserStudioFilter,
} from '@/lib/adminUserList';
import type {
  AppPortal,
  AppUserRole,
  GradeLevel,
  MathLearningStage,
} from '@/lib/authTypes';

const PAGE_SIZE = 6;

interface AdminUserListPanelProps {
  currentUserId: string;
  feedback: string;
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
  users: AdminUserEditor[];
}

export default function AdminUserListPanel({
  currentUserId,
  feedback,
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
  users,
}: AdminUserListPanelProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<AdminUserRoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<AdminUserStatusFilter>('all');
  const [portalFilter, setPortalFilter] = useState<AdminUserPortalFilter>('all');
  const [studioFilter, setStudioFilter] = useState<AdminUserStudioFilter>('all');
  const [page, setPage] = useState(1);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const filteredUsers = useMemo(
    () =>
      filterAdminUsers(users, {
        portal: portalFilter,
        query,
        role: roleFilter,
        status: statusFilter,
        studioAccess: studioFilter,
      }),
    [portalFilter, query, roleFilter, statusFilter, studioFilter, users],
  );
  const pagination = useMemo(
    () => paginateAdminUsers(filteredUsers, page, PAGE_SIZE),
    [filteredUsers, page],
  );
  const editingUser = useMemo(
    () => users.find((user) => user.id === editingUserId) ?? null,
    [editingUserId, users],
  );

  return (
    <section className="claude-soft-card rounded-[2rem] p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">用户列表</h2>
          <p className="mt-1 text-sm text-[var(--claude-text-500)]">
            支持按角色、状态、默认入口和工作台权限快速筛选；列表本身只保留摘要信息，详细修改放到弹框里做。
          </p>
        </div>
        <div className="rounded-[1rem] bg-[var(--claude-bg-100)] px-4 py-3 text-sm text-[var(--claude-text-500)]">
          当前显示 {pagination.items.length} / {pagination.totalResults} 条
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <input
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="搜索用户名或显示名"
          value={query}
        />
        <select
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => {
            setRoleFilter(event.target.value as AdminUserRoleFilter);
            setPage(1);
          }}
          value={roleFilter}
        >
          <option value="all">全部角色</option>
          <option value="learner">学习用户</option>
          <option value="admin">管理员</option>
        </select>
        <select
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => {
            setStatusFilter(event.target.value as AdminUserStatusFilter);
            setPage(1);
          }}
          value={statusFilter}
        >
          <option value="all">全部状态</option>
          <option value="active">启用中</option>
          <option value="inactive">已禁用</option>
        </select>
        <select
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => {
            setPortalFilter(event.target.value as AdminUserPortalFilter);
            setPage(1);
          }}
          value={portalFilter}
        >
          <option value="all">全部默认入口</option>
          <option value="admin">后台管理</option>
          <option value="student">学习首页</option>
          <option value="studio">AI 工作台</option>
        </select>
        <select
          className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) => {
            setStudioFilter(event.target.value as AdminUserStudioFilter);
            setPage(1);
          }}
          value={studioFilter}
        >
          <option value="all">全部工作台权限</option>
          <option value="enabled">已开通工作台</option>
          <option value="disabled">未开通工作台</option>
        </select>
      </div>

      {feedback ? (
        <p className="mt-4 text-sm text-[var(--claude-text-500)]">{feedback}</p>
      ) : null}

      <div className="mt-5 space-y-4">
        {pagination.items.length === 0 ? (
          <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-5 text-sm leading-6 text-[var(--claude-text-500)]">
            当前筛选条件下没有匹配用户。可以清空关键词，或者放宽角色、状态和入口条件再看一轮。
          </div>
        ) : (
          pagination.items.map((user) => (
            <AdminUserListItem
              key={user.id}
              onEdit={setEditingUserId}
              user={user}
            />
          ))
        )}
      </div>

      {pagination.totalPages > 1 ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--claude-text-500)]">
            第 {pagination.currentPage} / {pagination.totalPages} 页
          </p>
          <div className="flex gap-2">
            <button
              className="claude-button-secondary rounded-full px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={pagination.currentPage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              type="button"
            >
              上一页
            </button>
            <button
              className="claude-button-secondary rounded-full px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={pagination.currentPage === pagination.totalPages}
              onClick={() =>
                setPage((current) =>
                  Math.min(pagination.totalPages, current + 1),
                )
              }
              type="button"
            >
              下一页
            </button>
          </div>
        </div>
      ) : null}

      <AdminUserEditDialog
        currentUserId={currentUserId}
        isOpen={!!editingUser}
        isPending={isPending}
        onCanAccessStudioChange={onCanAccessStudioChange}
        onClose={() => setEditingUserId(null)}
        onDefaultPortalChange={onDefaultPortalChange}
        onDeleteUser={(userId) => {
          onDeleteUser(userId);
          if (editingUserId === userId) {
            setEditingUserId(null);
          }
        }}
        onDisplayNameChange={onDisplayNameChange}
        onGradeLevelChange={onGradeLevelChange}
        onMathStageChange={onMathStageChange}
        onPasswordChange={onPasswordChange}
        onRoleChange={onRoleChange}
        onSaveUser={onSaveUser}
        onStatusChange={onStatusChange}
        user={editingUser}
      />
    </section>
  );
}
