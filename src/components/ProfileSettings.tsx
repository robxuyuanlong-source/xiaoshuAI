'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import LogoutButton from './LogoutButton';
import AccountDataControls from './AccountDataControls';
import DemoDataResetControl from './DemoDataResetControl';
import AdultLearningProfileFields from './profile/AdultLearningProfileFields';
import { getLearningMemorySections, type LearningMemory } from '@/lib/learningMemory';
import {
  getCurrentLearningPlanStage,
  getLearningPlanProgress,
  type LearningPlan,
} from '@/lib/learningPlan';
import type { AppUser } from '@/lib/authTypes';

interface ProfileSettingsProps {
  currentUser: AppUser;
  learningPlan: LearningPlan | null;
  memory: LearningMemory;
}

export default function ProfileSettings({
  currentUser,
  learningPlan,
  memory,
}: ProfileSettingsProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [password, setPassword] = useState('');
  const [defaultPortal, setDefaultPortal] = useState<
    Extract<AppUser['defaultPortal'], 'student' | 'studio'>
  >(currentUser.defaultPortal === 'studio' ? 'studio' : 'student');
  const [foundationLevel, setFoundationLevel] = useState(currentUser.foundationLevel);
  const [learningDirection, setLearningDirection] = useState(currentUser.learningDirection);
  const [goalContext, setGoalContext] = useState(currentUser.goalContext ?? '');
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();
  const memorySections = getLearningMemorySections(memory);
  const currentStage = getCurrentLearningPlanStage(learningPlan);
  const planProgress = getLearningPlanProgress(learningPlan);
  const primaryPortalHref =
    currentUser.role === 'admin'
      ? '/student'
      : currentUser.defaultPortal === 'studio' && currentUser.canAccessStudio
        ? '/studio'
        : '/student';
  const primaryPortalLabel =
    currentUser.role === 'admin'
      ? '打开自学工作台'
      : currentUser.defaultPortal === 'studio' && currentUser.canAccessStudio
        ? '返回 AI 工作台'
        : '返回学习首页';
  const shellClass =
    currentUser.role === 'admin' ? 'theme-shell-admin' : 'theme-shell-student';

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            displayName,
            ...(currentUser.role !== 'admin'
              ? {
                  defaultPortal,
                  foundationLevel,
                  learningDirection,
                  goalContext,
                }
              : {}),
            password: password || undefined,
          }),
        });
        const payload = (await response.json()) as {
          error?: string;
          user?: AppUser;
        };

        if (!response.ok || !payload.user) {
          throw new Error(payload.error || '更新个人资料失败。');
        }

        setDisplayName(payload.user.displayName);
        setPassword('');
        if (payload.user.role !== 'admin') {
          setDefaultPortal(
            payload.user.defaultPortal === 'studio' ? 'studio' : 'student',
          );
          setFoundationLevel(payload.user.foundationLevel);
          setLearningDirection(payload.user.learningDirection);
          setGoalContext(payload.user.goalContext ?? '');
        }
        setFeedback('个人资料已更新。');
        router.refresh();
      } catch (submitError) {
        setFeedback(
          submitError instanceof Error ? submitError.message : '更新个人资料失败。',
        );
      }
    });
  }

  return (
    <main className={`${shellClass} min-h-screen px-4 py-8 sm:px-6 lg:px-8`}>
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <section className="claude-card rounded-[2rem] p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
                Profile
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[var(--claude-text-100)]">
                个人资料
              </h1>
              <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
                管理你的账号资料，并查看当前账号下沉淀的长期学习记忆。
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {currentUser.role !== 'admin' ? (
                <Link className="claude-button-secondary rounded-full px-4 py-2 text-sm" href="/student/activate">
                  会员开通
                </Link>
              ) : null}
              <Link className="claude-button-secondary rounded-full px-4 py-2 text-sm" href={primaryPortalHref}>
                {primaryPortalLabel}
              </Link>
              <LogoutButton />
              {currentUser.role === 'admin' ? (
                <Link className="claude-button-secondary rounded-full px-4 py-2 text-sm" href="/admin">
                  打开后台
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="claude-card rounded-[2rem] p-6">
            <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">账号信息</h2>
            <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="profile-display-name">
                  显示名
                </label>
                <input
                  className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
                  id="profile-display-name"
                  onChange={(event) => setDisplayName(event.target.value)}
                  value={displayName}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="profile-username">
                  用户名
                </label>
                <input
                  className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] px-4 py-3 text-[var(--claude-text-500)] outline-none"
                  disabled
                  id="profile-username"
                  value={`@${currentUser.username}`}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="profile-password">
                  新密码
                </label>
                <input
                  className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
                  id="profile-password"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="留空则不修改密码"
                  type="password"
                  value={password}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                    角色
                  </p>
                  <p className="mt-2 text-sm text-[var(--claude-text-100)]">
                    {currentUser.role === 'admin' ? '管理员' : '学习用户'}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                    最近登录
                  </p>
                  <p className="mt-2 text-sm text-[var(--claude-text-100)]">
                    {currentUser.lastLoginAt
                      ? new Intl.DateTimeFormat('zh-CN', {
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        }).format(currentUser.lastLoginAt)
                      : '从未登录'}
                  </p>
                </div>
              </div>
              {currentUser.role !== 'admin' ? (
                <AdultLearningProfileFields
                  canAccessStudio={currentUser.canAccessStudio}
                  defaultPortal={defaultPortal}
                  foundationLevel={foundationLevel}
                  goalContext={goalContext}
                  learningDirection={learningDirection}
                  onDefaultPortalChange={setDefaultPortal}
                  onFoundationLevelChange={setFoundationLevel}
                  onGoalContextChange={setGoalContext}
                  onLearningDirectionChange={setLearningDirection}
                />
              ) : null}
              {feedback ? <p className="text-sm text-[var(--claude-text-500)]">{feedback}</p> : null}
              <button
                className="claude-button-primary rounded-2xl px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-70"
                disabled={isPending}
                type="submit"
              >
                保存资料
              </button>
            </form>
          </section>

          <section className="claude-soft-card rounded-[2rem] p-6">
            <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">长期学习记忆</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              这部分内容由学习系统按你的账号持续沉淀，跨会话和跨页面共用。
            </p>
            {memorySections.length === 0 ? (
              <p className="mt-5 rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
                当前还没有沉淀出稳定记忆。继续在学习系统里对话后，这里会逐步出现你的学习画像。
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {memorySections.map((section) => (
                  <div
                    className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4"
                    key={section.label}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                      {section.label}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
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
          </section>
        </div>

        <section className="claude-card rounded-[2rem] p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">学习计划概览</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                这里显示当前账号最近的一份学习计划和阶段进度。
              </p>
            </div>
            <Link className="claude-button-secondary rounded-full px-4 py-2 text-sm" href={primaryPortalHref}>
              {currentUser.role === 'admin' ? '切回学习系统' : '返回当前入口继续学习'}
            </Link>
          </div>

          {!learningPlan ? (
            <p className="mt-5 rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
              你还没有生成学习计划。回到工作台后可以让 AI 为你创建分阶段计划，并在阶段结束时自动安排测评。
            </p>
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.95fr]">
              <div className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                      {learningPlan.title}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                      {learningPlan.goal}
                    </p>
                  </div>
                  <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                    {learningPlan.status === 'completed'
                      ? '已完成'
                      : learningPlan.status === 'active'
                        ? '进行中'
                        : '草稿/归档'}
                  </span>
                </div>

                {currentStage ? (
                  <div className="mt-4 rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                      当前阶段
                    </p>
                    <p className="mt-2 text-sm text-[var(--claude-text-100)]">
                      第 {currentStage.stageIndex + 1} 阶段 · {currentStage.title}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
                      {currentStage.description}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                  计划进度
                </p>
                <p className="mt-2 text-sm text-[var(--claude-text-100)]">
                  已通过 {planProgress.passedStages} / {planProgress.totalStages} 个阶段
                </p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-[var(--claude-bg-000)]">
                  <div
                    className="h-full rounded-full bg-[var(--claude-accent)] transition-[width]"
                    style={{ width: `${planProgress.percentage}%` }}
                  />
                </div>
                <div className="mt-4 space-y-2">
                  {learningPlan.stages.map((stage) => (
                    <div
                      className="flex items-center justify-between rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-3 py-2"
                      key={stage.id}
                    >
                      <p className="text-sm text-[var(--claude-text-100)]">
                        {stage.stageIndex + 1}. {stage.title}
                      </p>
                      <span className="text-xs text-[var(--claude-text-500)]">
                        {stage.status === 'passed'
                          ? '已通过'
                          : stage.status === 'in_progress'
                            ? '学习中'
                            : stage.status === 'available'
                              ? '待开始'
                              : '未解锁'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
        {currentUser.username === 'adult-demo' ? <DemoDataResetControl /> : null}
        {currentUser.role !== 'admin' ? <AccountDataControls /> : null}
      </div>
    </main>
  );
}
