'use client';

import { useEffect, useRef, useState } from 'react';
import LearningPlanPanel from './LearningPlanPanel';
import LearningMemoryPanel from './LearningMemoryPanel';
import SidebarUserMenu from './SidebarUserMenu';
import StudentLearningFocusPanel from './StudentLearningFocusPanel';
import type { AppUser } from '@/lib/authTypes';
import type { LearningMemory } from '@/lib/learningMemory';
import type { LearningPlan } from '@/lib/learningPlan';
import type { LongTaskKind } from '@/lib/longTaskProgress';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import { getStudentTutorWorkspaceConfig } from '@/lib/studentTutorWorkspace';

const SESSION_TIME_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

interface SessionSummary {
  id: string;
  isPinned: boolean;
  preview: string;
  title: string;
  updatedAt: number;
}

interface WorkspaceSidebarProps {
  disabled?: boolean;
  experienceVariant?: 'studio' | 'student';
  isOpen: boolean;
  activeSessionId: string;
  currentUser: AppUser;
  learningMemory: LearningMemory;
  learningPlanFeedback?: string;
  learningPlan: LearningPlan | null;
  memoryDisabled?: boolean;
  isMemoryRefreshing?: boolean;
  planBusyStartedAt?: number | null;
  planBusyTask?: LongTaskKind | null;
  planDisabled?: boolean;
  sessions: SessionSummary[];
  studentTheme?: StudentAgeTheme;
  onLearningPlanAdvance: (stageId: string) => void;
  onLearningPlanAssessment: (stageId: string) => void;
  onLearningPlanKickoff: (stageId: string) => void;
  onLearningPlanDelete: () => void;
  onLearningPlanOpenAssessment: (stageId: string) => void;
  onLearningPlanQuickCheck: (stageId: string) => void;
  onLearningPlanRefreshProgress: (stageId: string) => void;
  onLearningMemoryClear: () => void;
  onLearningPlanCreate: () => void;
  onLearningPlanStart: (stageId: string) => void;
  onSessionDelete: (sessionId: string) => void;
  onSessionPinToggle: (sessionId: string) => void;
  onSessionRename: (sessionId: string, title: string) => void;
  onNewConversation: () => void;
  onSessionSelect: (sessionId: string) => void;
  onToggle: () => void;
}

function formatSessionTime(updatedAt: number) {
  return SESSION_TIME_FORMATTER.format(updatedAt);
}

function SidebarToggleIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M4 5.75A1.75 1.75 0 0 1 5.75 4h12.5A1.75 1.75 0 0 1 20 5.75v12.5A1.75 1.75 0 0 1 18.25 20H5.75A1.75 1.75 0 0 1 4 18.25Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M9 4.8v14.4" stroke="currentColor" strokeWidth="1.6" />
      <path
        d={collapsed ? 'M13 9.5 16.5 12 13 14.5' : 'M16 9.5 12.5 12 16 14.5'}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

function PinIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill={filled ? 'currentColor' : 'none'}
      viewBox="0 0 24 24"
    >
      <path
        d="m14.8 4.5 4.7 4.7-2.3 1.4v4.2l-3.4-3.4-4.4 4.4-.8-.8 4.4-4.4-3.4-3.4h4.2Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function RenameIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="m4 20 4.4-1 9.1-9.1-3.4-3.4L5 15.6 4 20Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
      <path
        d="m12.8 7.2 3.4 3.4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M5 7h14M9 7V5.8c0-.99.81-1.8 1.8-1.8h2.4c.99 0 1.8.81 1.8 1.8V7m-8.9 0 .7 10.2c.08 1.06.96 1.88 2.02 1.88h6.4c1.06 0 1.94-.82 2.02-1.88L18 7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export default function WorkspaceSidebar({
  activeSessionId,
  currentUser,
  disabled,
  experienceVariant = 'studio',
  isOpen,
  learningMemory,
  learningPlanFeedback,
  learningPlan,
  memoryDisabled,
  isMemoryRefreshing,
  planBusyStartedAt = null,
  planBusyTask = null,
  planDisabled,
  onLearningPlanAdvance,
  onLearningPlanAssessment,
  onLearningPlanKickoff,
  onLearningPlanDelete,
  onLearningPlanOpenAssessment,
  onLearningPlanQuickCheck,
  onLearningPlanRefreshProgress,
  onLearningMemoryClear,
  onLearningPlanCreate,
  onLearningPlanStart,
  onSessionDelete,
  onSessionPinToggle,
  onSessionRename,
  onNewConversation,
  onSessionSelect,
  studentTheme,
  onToggle,
  sessions,
}: WorkspaceSidebarProps) {
  const isStudentExperience = experienceVariant === 'student';
  const studentWorkspaceConfig =
    isStudentExperience && studentTheme
      ? getStudentTutorWorkspaceConfig(studentTheme)
      : null;
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [menuSessionId, setMenuSessionId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!menuContainerRef.current?.contains(event.target as Node)) {
        setMenuSessionId(null);
      }
    }

    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  function startRename(sessionId: string, currentTitle: string) {
    setEditingSessionId(sessionId);
    setRenameDraft(currentTitle);
    setMenuSessionId(null);
  }

  function submitRename(sessionId: string) {
    const nextTitle = renameDraft.trim();
    if (!nextTitle) {
      setEditingSessionId(null);
      setRenameDraft('');
      return;
    }

    onSessionRename(sessionId, nextTitle);
    setEditingSessionId(null);
    setRenameDraft('');
  }

  if (!isOpen) {
    return (
      <aside className="workspace-sidebar-rail relative z-20 hidden h-full shrink-0 border-r border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] lg:flex lg:w-[72px] lg:flex-col lg:items-center lg:px-2 lg:py-4">
        <button
          aria-label="展开左栏"
          className="claude-button-secondary flex h-10 w-10 items-center justify-center rounded-xl"
          onClick={onToggle}
          type="button"
        >
          <SidebarToggleIcon collapsed />
        </button>

        <div className="workspace-sidebar-counter mt-4 w-full rounded-[1.1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-1.5 py-3 text-center">
          <p className="whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.08em] text-[var(--claude-text-500)]">
            {isStudentExperience ? '记录' : 'Chats'}
          </p>
          <p className="mt-2 text-lg font-semibold text-[var(--claude-text-100)]">
            {sessions.length}
          </p>
        </div>

        <div className="mt-auto">
          <SidebarUserMenu
            compact
            showStudioLink={!isStudentExperience}
            user={currentUser}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside className="workspace-sidebar-shell relative z-20 hidden h-full w-[336px] shrink-0 border-r border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] lg:flex">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col items-stretch gap-3 overflow-y-auto pl-4 pr-3 pb-3 pt-3">
          <div className="flex items-center justify-end">
            <button
              aria-label="收起左栏"
              className="claude-button-secondary flex h-10 w-10 items-center justify-center rounded-xl"
              onClick={onToggle}
              type="button"
            >
              <SidebarToggleIcon collapsed={false} />
            </button>
          </div>

          <div className="workspace-sidebar-intro claude-card w-full shrink-0 rounded-[1.75rem] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--claude-accent)]">
              {isStudentExperience
                ? studentWorkspaceConfig?.introEyebrow ?? '今日学习'
                : 'AI Tutor'}
            </p>
            <h1 className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
              {isStudentExperience
                ? studentWorkspaceConfig?.introTitle ?? '今天先做什么'
                : '认知实验室'}
            </h1>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
              {isStudentExperience
                ? studentWorkspaceConfig?.introDescription ??
                  '先看下一步，做完再继续。这里不会一次塞很多内容。'
                : '以对话推演、概念拆解与交互实验重构理解过程，让抽象知识在可操作的可视化场景中被真正掌握。'}
            </p>
          </div>

          {isStudentExperience ? (
            <StudentLearningFocusPanel
              busyStartedAt={planBusyStartedAt}
              busyTask={planBusyTask}
              disabled={planDisabled}
              feedback={learningPlanFeedback}
              memory={learningMemory}
              onAdvanceStage={onLearningPlanAdvance}
              onCreatePlan={onLearningPlanCreate}
              onKickoffStage={onLearningPlanKickoff}
              onOpenAssessment={onLearningPlanOpenAssessment}
              onQuickCheckStage={onLearningPlanQuickCheck}
              onRefreshProgress={onLearningPlanRefreshProgress}
              onStartStage={onLearningPlanStart}
              plan={learningPlan}
              studentTheme={studentTheme}
            />
          ) : (
            <>
              <LearningMemoryPanel
                disabled={memoryDisabled}
                isRefreshing={isMemoryRefreshing}
                memory={learningMemory}
                onClear={onLearningMemoryClear}
              />

              <LearningPlanPanel
                busyStartedAt={planBusyStartedAt}
                busyTask={planBusyTask}
                disabled={planDisabled}
                feedback={learningPlanFeedback}
                onAdvanceStage={onLearningPlanAdvance}
                onCreatePlan={onLearningPlanCreate}
                onDeletePlan={onLearningPlanDelete}
                onGenerateAssessment={onLearningPlanAssessment}
                onKickoffStage={onLearningPlanKickoff}
                onOpenAssessment={onLearningPlanOpenAssessment}
                onQuickCheckStage={onLearningPlanQuickCheck}
                onRefreshProgress={onLearningPlanRefreshProgress}
                onStartStage={onLearningPlanStart}
                plan={learningPlan}
              />
            </>
          )}

          <div className="workspace-sidebar-chats claude-soft-card flex min-h-[220px] w-full flex-1 flex-col rounded-[1.75rem] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                {isStudentExperience
                  ? studentWorkspaceConfig?.sessionListTitle ?? '学习记录'
                  : '最近对话'}
              </p>
              <button
                className="claude-button-secondary rounded-full px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                disabled={disabled}
                onClick={onNewConversation}
                type="button"
              >
                {isStudentExperience
                  ? studentWorkspaceConfig?.newConversationLabel ?? '新提问'
                  : '新对话'}
              </button>
            </div>

            <div
              className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
              ref={menuContainerRef}
            >
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                const isEditing = session.id === editingSessionId;
                const isMenuOpen = session.id === menuSessionId;

                return (
                  <div
                    className={[
                      'workspace-session-card relative rounded-[1.3rem] border bg-[var(--claude-bg-100)] p-3 transition-colors',
                      isActive
                        ? 'workspace-session-card-active border-[color:var(--claude-border-strong)]'
                        : 'border-[color:var(--claude-border)] hover:bg-[var(--claude-bg-000)]',
                    ].join(' ')}
                    key={session.id}
                  >
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {session.isPinned ? (
                            <span className="claude-accent-pill inline-flex h-6 w-6 items-center justify-center rounded-full">
                              <PinIcon filled />
                            </span>
                          ) : null}
                          {isEditing ? (
                            <input
                              autoFocus
                              className="w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-2 py-1 text-sm font-semibold text-[var(--claude-text-100)] outline-none"
                              onBlur={() => submitRename(session.id)}
                              onChange={(event) => setRenameDraft(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  submitRename(session.id);
                                }

                                if (event.key === 'Escape') {
                                  setEditingSessionId(null);
                                  setRenameDraft('');
                                }
                              }}
                              value={renameDraft}
                            />
                          ) : (
                            <button
                              className="truncate text-left text-sm font-semibold text-[var(--claude-text-100)] disabled:cursor-not-allowed disabled:opacity-50"
                              disabled={disabled}
                              onClick={() => onSessionSelect(session.id)}
                              type="button"
                            >
                              {session.title}
                            </button>
                          )}
                        </div>
                        <button
                          className="mt-2 flex w-full items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={disabled || isEditing}
                          onClick={() => onSessionSelect(session.id)}
                          type="button"
                        >
                          <p className="line-clamp-2 text-xs leading-5 text-[var(--claude-text-500)]">
                            {session.preview}
                          </p>
                          <span className="shrink-0 text-[11px] text-[var(--claude-text-500)]">
                            {formatSessionTime(session.updatedAt)}
                          </span>
                        </button>
                      </div>

                      <button
                        aria-label={`${session.title}更多操作`}
                        className="claude-button-secondary flex h-8 w-8 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={disabled}
                        onClick={() =>
                          setMenuSessionId((current) =>
                            current === session.id ? null : session.id,
                          )
                        }
                        type="button"
                      >
                        <MoreIcon />
                      </button>
                    </div>

                    {isMenuOpen ? (
                      <div className="workspace-session-menu claude-card absolute right-3 top-12 z-20 w-[176px] rounded-lg p-2 shadow-[var(--claude-shadow)]">
                        <button
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[var(--claude-text-300)] hover:bg-[var(--claude-bg-200)]"
                          onClick={() => startRename(session.id, session.title)}
                          type="button"
                        >
                          <RenameIcon />
                          <span>重命名</span>
                        </button>
                        <button
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[var(--claude-text-300)] hover:bg-[var(--claude-bg-200)]"
                          onClick={() => {
                            onSessionPinToggle(session.id);
                            setMenuSessionId(null);
                          }}
                          type="button"
                        >
                          <PinIcon filled={session.isPinned} />
                          <span>{session.isPinned ? '取消置顶' : '置顶'}</span>
                        </button>
                        <button
                          className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-[var(--claude-danger)] hover:bg-[var(--claude-danger-soft)]"
                          onClick={() => {
                            onSessionDelete(session.id);
                            setMenuSessionId(null);
                          }}
                          type="button"
                        >
                          <TrashIcon />
                          <span>删除</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="w-full shrink-0 px-3 pb-3 pt-2">
          <SidebarUserMenu
            showStudioLink={!isStudentExperience}
            user={currentUser}
          />
        </div>
      </div>
    </aside>
  );
}
