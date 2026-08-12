import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  getLearningMemorySections,
  hasLearningMemory,
  type LearningMemory,
} from '@/lib/learningMemory';
import {
  getCurrentLearningPlanStage,
  getLearningPlanProgress,
  type LearningPlan,
} from '@/lib/learningPlan';
import type { StudentHomeTutorLinks } from '@/lib/studentHome';
import {
  formatStudentHomeStageStatus,
  formatStudentHomeTimestamp,
} from './studentHomeDashboardHelpers';

interface StudentHomeArchiveDetailsProps {
  learningMemory: LearningMemory;
  learningPlan: LearningPlan | null;
  relatedSessions: StudentHomeTutorLinks['relatedSessions'];
}

function ArchiveBlock({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="rounded-[1.3rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--claude-text-500)]">
        {title}
      </p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function PlanArchiveBlock({ learningPlan }: { learningPlan: LearningPlan | null }) {
  const currentStage = getCurrentLearningPlanStage(learningPlan);
  const progress = getLearningPlanProgress(learningPlan);

  if (!learningPlan || !currentStage) {
    return (
      <p className="text-sm leading-6 text-[var(--claude-text-500)]">
        还没有学习计划。先选一个知识点，计划会自动出现在这里。
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-[var(--claude-text-500)]">
        当前在第 {currentStage.stageIndex + 1} 阶段，已完成 {progress.passedStages}/
        {progress.totalStages} 个阶段。
      </p>
      <div className="space-y-2">
        {learningPlan.stages.map((stage) => (
          <div
            className="flex items-center justify-between gap-3 rounded-[1rem] bg-[var(--claude-bg-000)] px-3 py-2"
            key={stage.id}
          >
            <p className="min-w-0 truncate text-sm text-[var(--claude-text-100)]">
              {stage.stageIndex + 1}. {stage.title}
            </p>
            <span className="shrink-0 text-xs text-[var(--claude-text-500)]">
              {formatStudentHomeStageStatus(stage.status)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MemoryArchiveBlock({ learningMemory }: { learningMemory: LearningMemory }) {
  const memorySections = getLearningMemorySections(learningMemory);

  if (!hasLearningMemory(learningMemory)) {
    return (
      <p className="text-sm leading-6 text-[var(--claude-text-500)]">
        还没有稳定记录。多完成几轮导学后，这里会慢慢变准确。
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {memorySections.map((section) => (
        <div key={section.label}>
          <p className="text-xs font-semibold text-[var(--claude-text-500)]">
            {section.label}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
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
  );
}

function RecentArchiveBlock({
  relatedSessions,
}: {
  relatedSessions: StudentHomeTutorLinks['relatedSessions'];
}) {
  if (relatedSessions.length === 0) {
    return (
      <p className="text-sm leading-6 text-[var(--claude-text-500)]">
        开始一次导学后，这里只放最近最相关的 2 条记录。
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {relatedSessions.slice(0, 2).map((session) => (
        <Link
          className="block rounded-[1rem] bg-[var(--claude-bg-000)] p-3 transition-colors hover:bg-[var(--claude-bg-200)]"
          href={session.href}
          key={session.id}
        >
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            {session.title}
          </p>
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--claude-text-500)]">
            {session.preview}
          </p>
          <p className="mt-2 text-[11px] text-[var(--claude-text-500)]">
            {formatStudentHomeTimestamp(session.updatedAt)}
          </p>
        </Link>
      ))}
    </div>
  );
}

export default function StudentHomeArchiveDetails({
  learningMemory,
  learningPlan,
  relatedSessions,
}: StudentHomeArchiveDetailsProps) {
  return (
    <details className="student-panel-card claude-card rounded-[2rem] p-6">
      <summary className="cursor-pointer list-none">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">
              更多学习档案
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              展开后再看计划、学习记录和需要补的地方。
            </p>
          </div>
          <span className="claude-button-secondary w-fit rounded-full px-4 py-2 text-sm">
            展开
          </span>
        </div>
      </summary>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <ArchiveBlock title="学习计划">
          <PlanArchiveBlock learningPlan={learningPlan} />
        </ArchiveBlock>
        <ArchiveBlock title="学习记录">
          <MemoryArchiveBlock learningMemory={learningMemory} />
        </ArchiveBlock>
        <ArchiveBlock title="最近学过">
          <RecentArchiveBlock relatedSessions={relatedSessions} />
        </ArchiveBlock>
      </div>
    </details>
  );
}
