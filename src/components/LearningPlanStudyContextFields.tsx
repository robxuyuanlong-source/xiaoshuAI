interface LearningPlanStudyContextFieldsProps {
  currentLevel: string;
  examFocus: boolean;
  materialsSummary: string;
  onCurrentLevelChange: (value: string) => void;
  onExamFocusChange: (value: boolean) => void;
  onMaterialsSummaryChange: (value: string) => void;
  onTimelineChange: (value: string) => void;
  onWeeklyHoursChange: (value: string) => void;
  timeline: string;
  weeklyHours: string;
}

export const learningPlanFieldClass =
  'w-full min-w-0 max-w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm text-[var(--claude-text-100)] transition-colors focus:border-[color:var(--claude-border-strong)]';

export default function LearningPlanStudyContextFields({
  currentLevel,
  examFocus,
  materialsSummary,
  onCurrentLevelChange,
  onExamFocusChange,
  onMaterialsSummaryChange,
  onTimelineChange,
  onWeeklyHoursChange,
  timeline,
  weeklyHours,
}: LearningPlanStudyContextFieldsProps) {
  return (
    <details className="min-w-0 rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[var(--claude-text-100)]">
        补充学习条件（可选）
      </summary>
      <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
        不填也可以直接生成。只有当时间、考试或材料很明确时再补充。
      </p>

      <div className="mt-4">
        <label
          className="mb-2 block text-sm font-semibold text-[var(--claude-text-300)]"
          htmlFor="learning-plan-level"
        >
          你现在大概在哪？
        </label>
        <input
          className={learningPlanFieldClass}
          id="learning-plan-level"
          onChange={(event) => onCurrentLevelChange(event.target.value)}
          placeholder="也可以自己写，例如：概念能听懂，但一做题就不会迁移"
          value={currentLevel}
        />
      </div>

      <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
        <div>
          <label
            className="mb-2 block text-sm font-semibold text-[var(--claude-text-300)]"
            htmlFor="learning-plan-timeline"
          >
            希望多久推进完？
          </label>
          <input
            className={learningPlanFieldClass}
            id="learning-plan-timeline"
            onChange={(event) => onTimelineChange(event.target.value)}
            placeholder="例如：本月月底前"
            value={timeline}
          />
        </div>
        <div>
          <label
            className="mb-2 block text-sm font-semibold text-[var(--claude-text-300)]"
            htmlFor="learning-plan-weekly-hours"
          >
            每周小时
          </label>
          <input
            className={learningPlanFieldClass}
            id="learning-plan-weekly-hours"
            min="1"
            onChange={(event) => onWeeklyHoursChange(event.target.value)}
            type="number"
            value={weeklyHours}
          />
        </div>
      </div>

      <label className="mt-4 flex min-h-11 items-start gap-3 rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm text-[var(--claude-text-300)]">
        <input
          checked={examFocus}
          className="mt-1 h-5 w-5 shrink-0"
          onChange={(event) => onExamFocusChange(event.target.checked)}
          type="checkbox"
        />
        <span>
          <span className="block font-semibold text-[var(--claude-text-100)]">
            我有考试或重要测验节点
          </span>
          <span className="mt-1 block text-xs leading-5 text-[var(--claude-text-500)]">
            勾选后，计划会更重视课内高频题、阶段测评和冲刺节奏。
          </span>
        </span>
      </label>

      <div className="mt-4">
        <label
          className="mb-2 block text-sm font-semibold text-[var(--claude-text-300)]"
          htmlFor="learning-plan-materials"
        >
          课程材料或范围（选填）
        </label>
        <textarea
          className={`${learningPlanFieldClass} min-h-[92px] resize-y leading-7`}
          id="learning-plan-materials"
          onChange={(event) => onMaterialsSummaryChange(event.target.value)}
          placeholder="可以粘贴课程大纲、教材章节、考试范围，留空也可以。"
          value={materialsSummary}
        />
      </div>
    </details>
  );
}
