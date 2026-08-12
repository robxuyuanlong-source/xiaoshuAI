'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import type { StudentExerciseMode } from '@/lib/studentPractice';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import {
  summarizeStudentExerciseWorkspaceState,
} from '@/lib/studentPracticeWorkspace';
import { useStudentPracticeWorkspace } from '@/lib/useStudentPracticeWorkspace';

interface StudentPracticeProgressPanelProps {
  dailyModes: StudentExerciseMode[];
  dailyTutorHref?: string | null;
  recoveryModes: StudentExerciseMode[];
  recoveryTutorHref?: string | null;
  studentTheme?: StudentAgeTheme;
  userId: string;
}

interface ProgressSummaryCardProps {
  completed: number;
  ctaLabel?: string;
  description: string;
  href?: string | null;
  title: string;
  total: number;
}

function ProgressSummaryCard({
  completed,
  ctaLabel,
  description,
  href,
  title,
  total,
}: ProgressSummaryCardProps) {
  return (
    <article className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
      <p className="text-base font-semibold text-[var(--claude-text-100)]">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]">
        {completed} / {total}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {description}
      </p>
      {href && ctaLabel ? (
        <Link
          className="claude-button-secondary mt-4 inline-flex rounded-full px-4 py-2 text-sm"
          href={href}
        >
          {ctaLabel}
        </Link>
      ) : null}
    </article>
  );
}

export default function StudentPracticeProgressPanel({
  dailyModes,
  dailyTutorHref,
  recoveryModes,
  recoveryTutorHref,
  studentTheme = 'teen',
  userId,
}: StudentPracticeProgressPanelProps) {
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';
  const { workspaceState: dailyState } = useStudentPracticeWorkspace(dailyModes, {
    readOnly: true,
    storageKeySuffix: 'modes',
    userId,
  });
  const { workspaceState: recoveryState } = useStudentPracticeWorkspace(
    recoveryModes,
    {
      readOnly: true,
      storageKeySuffix: 'recovery',
      userId,
    },
  );

  const dailySummary = useMemo(
    () => summarizeStudentExerciseWorkspaceState(dailyState, dailyModes),
    [dailyModes, dailyState],
  );
  const recoverySummary = useMemo(
    () => summarizeStudentExerciseWorkspaceState(recoveryState, recoveryModes),
    [recoveryModes, recoveryState],
  );

  return (
    <section className={isSenior ? 'student-content-section' : 'claude-card rounded-[2rem] p-6'}>
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '练习小进度' : '练习进度'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {isJunior
          ? '这里会记录你已经做完了多少小练习，方便你知道这一关推进到哪了。'
          : '这里读取专项练习的最新同步结果，帮助你看到补强和日常练习推进到了哪里。'}
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ProgressSummaryCard
          completed={recoverySummary.completed}
          ctaLabel={isJunior ? '继续补一补' : '继续专项补强'}
          description={
            isJunior
              ? '先看看刚才暴露出来的不熟步骤，是不是已经一条一条补好了。'
              : '优先看最近测评暴露出的 gaps 是否已经被逐条补强。'
          }
          href={recoveryTutorHref}
          title={isJunior ? '补一补进度' : '专项补强进度'}
          total={recoverySummary.total}
        />
        <ProgressSummaryCard
          completed={dailySummary.completed}
          ctaLabel={isJunior ? '回到这一关导学' : '回到阶段导学'}
          description={
            isJunior
              ? '平时练一练里有基础巩固、补卡点和检查前的小自测。'
              : '日常练习模式包含基础巩固、薄弱点专项和测评前自检。'
          }
          href={dailyTutorHref}
          title={isJunior ? '平时练一练进度' : '日常练习进度'}
          total={dailySummary.total}
        />
      </div>
      <p className="mt-4 text-xs leading-5 text-[var(--claude-text-500)]">
        {isJunior
          ? '这些进度会先同步保存下来，也会在现在这个浏览器里留一份小记录。'
          : '这些进度现在会优先同步到服务端，同时保留当前浏览器里的本地副本。'}
      </p>
    </section>
  );
}
