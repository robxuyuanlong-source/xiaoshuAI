import type { GradeLevel, MathLearningStage } from '@/lib/authTypes';
import {
  getRecommendedKnowledgePointsForGrade,
  resolveDefaultKnowledgeGrade,
} from '@/lib/mathKnowledgeCatalog';

interface StudentKnowledgePointStarterProps {
  gradeLevel: GradeLevel;
  mathStage: MathLearningStage;
  onCreatePlan?: (knowledgePointId?: string) => void;
}

export default function StudentKnowledgePointStarter({
  gradeLevel,
  mathStage,
  onCreatePlan,
}: StudentKnowledgePointStarterProps) {
  const recommendedPoints = getRecommendedKnowledgePointsForGrade(gradeLevel, 1, mathStage);
  const primaryPoint = recommendedPoints[0] ?? null;
  const resolvedGrade = resolveDefaultKnowledgeGrade(gradeLevel, mathStage);
  const gradeLabel = primaryPoint?.gradeLabel ?? resolvedGrade;

  if (!primaryPoint) {
    return null;
  }

  return (
    <div className="mt-5 rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--claude-accent)]">
            年级知识点
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--claude-text-100)]">
            默认推荐 {gradeLabel} 数学
          </p>
        </div>
        <p className="text-xs leading-5 text-[var(--claude-text-500)]">
          先给一个默认入口，其他知识点进弹窗后再切换。
        </p>
      </div>
      <div className="mt-4 rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3">
        <p className="text-[11px] font-semibold text-[var(--claude-text-500)]">
          {primaryPoint.strand}
        </p>
        <p className="mt-1 text-sm font-semibold text-[var(--claude-text-100)]">
          {primaryPoint.title}
        </p>
        <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">
          {primaryPoint.description}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[
          {
            label: `从「${primaryPoint.title}」开始`,
            onClick: () => onCreatePlan?.(primaryPoint.id),
            primary: true,
          },
          {
            label: '自己选择知识点',
            onClick: () => onCreatePlan?.(),
            primary: false,
          },
        ].map((action) => (
          <button
            className={
              action.primary
                ? 'claude-button-primary rounded-full px-4 py-2 text-sm font-semibold'
                : 'claude-button-secondary rounded-full px-4 py-2 text-sm'
            }
            key={action.label}
            onClick={action.onClick}
            type="button"
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}
