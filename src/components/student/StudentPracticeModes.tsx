'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import type { StudentExerciseMode } from '@/lib/studentPractice';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import {
  countCompletedStudentExerciseDrills,
  createStudentExerciseWorkspaceState,
  summarizeStudentExerciseWorkspaceState,
} from '@/lib/studentPracticeWorkspace';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';
import { useStudentPracticeWorkspace } from '@/lib/useStudentPracticeWorkspace';
import StudentEmptyState from './StudentEmptyState';

interface StudentPracticeModesProps {
  description?: string;
  getTutorHref?: (mode: StudentExerciseMode) => string | null;
  highlightedModeId?: string | null;
  highlightedTopic?: string | null;
  highlightNote?: string;
  isHighlighted?: boolean;
  modes: StudentExerciseMode[];
  storageKeySuffix?: string;
  studentTheme?: StudentAgeTheme;
  tutorCtaLabel?: string;
  title?: string;
  userId: string;
}

export default function StudentPracticeModes({
  description = '除了阶段测评，这里提供几种适合成人自学节奏的方式：先补基础、再处理卡点、最后做自检。',
  getTutorHref,
  highlightedModeId = null,
  highlightedTopic = null,
  highlightNote,
  isHighlighted = false,
  modes,
  storageKeySuffix = 'modes',
  studentTheme = 'teen',
  tutorCtaLabel = '进入导学',
  title = '练习模式',
  userId,
}: StudentPracticeModesProps) {
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';
  const { workspaceState, setWorkspaceState } = useStudentPracticeWorkspace(
    modes,
    {
      storageKeySuffix,
      userId,
    },
  );

  const totalCompleted = useMemo(
    () => summarizeStudentExerciseWorkspaceState(workspaceState, modes).completed,
    [modes, workspaceState],
  );
  const totalDrills = useMemo(
    () => summarizeStudentExerciseWorkspaceState(workspaceState, modes).total,
    [modes, workspaceState],
  );
  const orderedModes = useMemo(() => {
    if (!highlightedModeId) {
      return modes;
    }

    return [...modes].sort((left, right) => {
      if (left.id === highlightedModeId) {
        return -1;
      }

      if (right.id === highlightedModeId) {
        return 1;
      }

      return 0;
    });
  }, [highlightedModeId, modes]);
  const displayDescription = isJunior ? formatJuniorTutorCopy(description) : description;
  const displayHighlightNote =
    isJunior && highlightNote ? formatJuniorTutorCopy(highlightNote) : highlightNote;
  const displayTitle = isJunior ? formatJuniorTutorCopy(title) : title;
  const displayTutorCtaLabel = isJunior
    ? formatJuniorTutorCopy(tutorCtaLabel)
    : tutorCtaLabel;

  function containsHighlightedTopic(value: string) {
    if (!highlightedTopic) {
      return false;
    }

    return value.replace(/\s+/g, ' ').trim().toLowerCase().includes(
      highlightedTopic.replace(/\s+/g, ' ').trim().toLowerCase(),
    );
  }

  function updateDrill(
    modeId: string,
    drillId: string,
    patch: Partial<{ completed: boolean; notes: string }>,
  ) {
    setWorkspaceState((current) => ({
      ...current,
      modes: {
        ...current.modes,
        [modeId]: {
          drills: {
            ...current.modes[modeId].drills,
            [drillId]: {
              ...current.modes[modeId].drills[drillId],
              ...patch,
            },
          },
        },
      },
    }));
  }

  function resetMode(modeId: string) {
    setWorkspaceState((current) => ({
      ...current,
      modes: {
        ...current.modes,
        [modeId]: createStudentExerciseWorkspaceState(
          modes.filter((mode) => mode.id === modeId),
        ).modes[modeId],
      },
    }));
  }

  return (
    <section
      className={[
        isSenior ? 'student-content-section' : 'claude-card rounded-[2rem] p-6',
        isHighlighted ? 'ring-2 ring-[var(--claude-accent)] ring-offset-2 ring-offset-transparent' : '',
      ].join(' ')}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">{displayTitle}</p>
          <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
            {displayDescription}
          </p>
          {displayHighlightNote ? (
            <p className="mt-3 rounded-[1rem] bg-[var(--claude-bg-100)] px-3 py-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {displayHighlightNote}
            </p>
          ) : null}
        </div>
        <div className="rounded-[1rem] bg-[var(--claude-bg-100)] px-4 py-3 text-sm text-[var(--claude-text-500)]">
          {isJunior
            ? `已完成 ${totalCompleted} / ${totalDrills} 个小练习`
            : `已完成 ${totalCompleted} / ${totalDrills} 个练习块`}
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-[var(--claude-text-500)]">
        当前记录会优先同步到服务端，并在本浏览器保留一份本地副本。
      </p>

      {modes.length === 0 ? (
        <StudentEmptyState
          actionHref="/student"
          actionLabel="返回首页制定学习目标"
          description="先制定学习目标并完成首个阶段，系统会根据阶段表现生成对应的练习块。"
          title="当前还没有可练习的内容"
        />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {orderedModes.map((mode) => {
          const modeRecord = workspaceState.modes[mode.id];
          const completedCount = countCompletedStudentExerciseDrills(modeRecord);
          const tutorHref = getTutorHref?.(mode) ?? null;
          const isModeHighlighted = highlightedModeId === mode.id;

          return (
            <article
              className={[
                'rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5',
                isModeHighlighted
                  ? 'ring-2 ring-[var(--claude-accent)] ring-offset-2 ring-offset-transparent'
                  : '',
              ].join(' ')}
              key={mode.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-[var(--claude-text-100)]">
                    {isJunior ? formatJuniorTutorCopy(mode.title) : mode.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--claude-text-500)]">
                    {isJunior
                      ? `已完成 ${completedCount} / ${mode.drills.length}`
                      : `已完成 ${completedCount} / ${mode.drills.length}`}
                  </p>
                </div>
                <button
                  className="claude-button-secondary rounded-full px-3 py-2 text-xs"
                  onClick={() => resetMode(mode.id)}
                  type="button"
                >
                  {isJunior ? '再做一遍' : '重新做'}
                </button>
              </div>

              <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
                {isJunior ? formatJuniorTutorCopy(mode.description) : mode.description}
              </p>
              {tutorHref ? (
                <Link
                  className="claude-button-secondary mt-4 inline-flex rounded-full px-4 py-2 text-sm"
                  href={tutorHref}
                >
                  {displayTutorCtaLabel}
                </Link>
              ) : null}

              <div className="mt-4 divide-y divide-[color:var(--claude-border)]">
                {mode.drills.map((drill) => (
                  <div
                    className={[
                      'py-3',
                      containsHighlightedTopic(drill.prompt)
                        ? 'border-l-2 border-[var(--claude-accent)] pl-3'
                        : '',
                    ].join(' ')}
                    key={drill.id}
                  >
                    <label className="flex min-h-11 items-start gap-3">
                      <input
                        checked={modeRecord?.drills[drill.id]?.completed ?? false}
                        className="mt-1 shrink-0"
                        onChange={(event) =>
                          updateDrill(mode.id, drill.id, {
                            completed: event.target.checked,
                          })
                        }
                        type="checkbox"
                      />
                      <span className="text-sm leading-6 text-[var(--claude-text-300)]">
                        {drill.prompt}
                      </span>
                    </label>
                    <textarea
                      aria-label={`${isJunior ? '练习记录' : '作答与自检记录'}：${drill.prompt}`}
                      className="mt-3 min-h-[96px] w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-3 py-2 text-sm"
                      onChange={(event) =>
                        updateDrill(mode.id, drill.id, {
                          notes: event.target.value,
                        })
                      }
                      placeholder={
                        isJunior
                          ? '写下你的做法、例子，或者哪里还不太会'
                          : '写下你的做法、例子、易错点或自检结果'
                      }
                      value={modeRecord?.drills[drill.id]?.notes ?? ''}
                    />
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
