'use client';

import type { AppPortal, GradeLevel, MathLearningStage } from '@/lib/authTypes';
import {
  getGradeLevelOptions,
  LEARNER_PORTAL_OPTIONS,
  MATH_STAGE_OPTIONS,
} from '@/lib/userPreferences';

interface LearnerAdminFieldsProps {
  canAccessStudio: boolean;
  defaultPortal: Exclude<AppPortal, 'admin'>;
  gradeLevel: GradeLevel;
  mathStage: MathLearningStage;
  onCanAccessStudioChange: (value: boolean) => void;
  onDefaultPortalChange: (value: Exclude<AppPortal, 'admin'>) => void;
  onGradeLevelChange: (value: GradeLevel) => void;
  onMathStageChange: (value: MathLearningStage) => void;
}

export default function LearnerAdminFields({
  canAccessStudio,
  defaultPortal,
  gradeLevel,
  mathStage,
  onCanAccessStudioChange,
  onDefaultPortalChange,
  onGradeLevelChange,
  onMathStageChange,
}: LearnerAdminFieldsProps) {
  const gradeOptions = getGradeLevelOptions(mathStage);

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-[var(--claude-text-300)]">
        <input
          checked={canAccessStudio}
          onChange={(event) => onCanAccessStudioChange(event.target.checked)}
          type="checkbox"
        />
        允许进入 AI 工作台
      </label>

      <select
        className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
        onChange={(event) =>
          onDefaultPortalChange(
            event.target.value === 'studio' ? 'studio' : 'student',
          )
        }
        value={defaultPortal}
      >
        {LEARNER_PORTAL_OPTIONS.map((option) => (
          <option
            disabled={option.value === 'studio' && !canAccessStudio}
            key={option.value}
            value={option.value}
          >
            默认首页：{option.label}
          </option>
        ))}
      </select>

      <div className="grid gap-3 sm:grid-cols-2">
        <select
          className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          onChange={(event) =>
            onMathStageChange(
              event.target.value === ''
                ? null
                : (event.target.value as Exclude<MathLearningStage, null>),
            )
          }
          value={mathStage ?? ''}
        >
          <option value="">未设置学段</option>
          {MATH_STAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          disabled={!mathStage}
          onChange={(event) =>
            onGradeLevelChange(
              event.target.value === '' ? null : (event.target.value as GradeLevel),
            )
          }
          value={gradeLevel ?? ''}
        >
          <option value="">{mathStage ? '未设置年级' : '请先选择学段'}</option>
          {gradeOptions.map((option) => (
            <option key={option.value ?? 'none'} value={option.value ?? ''}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
