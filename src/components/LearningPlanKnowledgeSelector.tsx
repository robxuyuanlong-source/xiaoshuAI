import type { KnownGradeLevel, MathKnowledgePoint } from '@/lib/mathKnowledgeCatalog';
import {
  ALL_MATH_GRADE_OPTIONS,
  getKnowledgePointsByGrade,
} from '@/lib/mathKnowledgeCatalog';

interface LearningPlanKnowledgeSelectorProps {
  onGradeLevelChange: (gradeLevel: KnownGradeLevel) => void;
  onKnowledgePointSelect: (knowledgePoint: MathKnowledgePoint) => void;
  selectedGradeLevel: KnownGradeLevel;
  selectedKnowledgePointId: string;
}

const cardBaseClass =
  'rounded-[1.15rem] border p-4 text-left transition-colors';

export default function LearningPlanKnowledgeSelector({
  onGradeLevelChange,
  onKnowledgePointSelect,
  selectedGradeLevel,
  selectedKnowledgePointId,
}: LearningPlanKnowledgeSelectorProps) {
  const knowledgePoints = getKnowledgePointsByGrade(selectedGradeLevel);
  const selectedPoint =
    knowledgePoints.find((point) => point.id === selectedKnowledgePointId) ??
    knowledgePoints[0] ??
    null;

  return (
    <section className="rounded-[1.35rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
      <div>
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">
          先选一个知识点
        </p>
        <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
          默认按你的年级带出推荐；需要补基础或提前学时，再切换年级。
        </p>
      </div>

      <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
        <label className="min-w-0 text-xs font-semibold text-[var(--claude-text-500)]">
          年级
          <select
            className="mt-2 w-full min-w-0 max-w-full rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-3 py-3 text-sm text-[var(--claude-text-100)] outline-none"
            onChange={(event) => onGradeLevelChange(event.target.value as KnownGradeLevel)}
            value={selectedGradeLevel}
          >
            {ALL_MATH_GRADE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.stageLabel} · {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-xs font-semibold text-[var(--claude-text-500)]">
          知识点
          <select
            className="mt-2 w-full min-w-0 max-w-full rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-3 py-3 text-sm text-[var(--claude-text-100)] outline-none"
            onChange={(event) => {
              const point = knowledgePoints.find((item) => item.id === event.target.value);
              if (point) {
                onKnowledgePointSelect(point);
              }
            }}
            value={selectedPoint?.id ?? ''}
          >
            {knowledgePoints.map((point) => (
              <option key={point.id} value={point.id}>
                {point.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedPoint ? (
        <div className={`${cardBaseClass} mt-4 min-w-0 border-[color:var(--claude-border)] bg-[var(--claude-bg-000)]`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--claude-accent)]">
            {selectedPoint.strand}
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--claude-text-100)]">
            {selectedPoint.gradeLabel} · {selectedPoint.title}
          </p>
          <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
            {selectedPoint.description}
          </p>
        </div>
      ) : null}
    </section>
  );
}
