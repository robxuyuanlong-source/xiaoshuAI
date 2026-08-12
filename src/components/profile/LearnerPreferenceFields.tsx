'use client';

import {
  getGradeLevelOptions,
  getLearnerPortalLabel,
  MATH_STAGE_OPTIONS,
  LEARNER_PORTAL_OPTIONS,
} from '@/lib/userPreferences';
import type { AppPortal, GradeLevel, MathLearningStage } from '@/lib/authTypes';

interface LearnerPreferenceFieldsProps {
  canAccessStudio: boolean;
  defaultPortal: Exclude<AppPortal, 'admin'>;
  gradeLevel: GradeLevel;
  mathStage: MathLearningStage;
  onDefaultPortalChange: (value: Exclude<AppPortal, 'admin'>) => void;
  onGradeLevelChange: (value: GradeLevel) => void;
  onMathStageChange: (value: MathLearningStage) => void;
}

export default function LearnerPreferenceFields({
  canAccessStudio,
  defaultPortal,
  gradeLevel,
  mathStage,
  onDefaultPortalChange,
  onGradeLevelChange,
  onMathStageChange,
}: LearnerPreferenceFieldsProps) {
  const gradeOptions = getGradeLevelOptions(mathStage);

  return (
    <section className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
      <div>
        <h3 className="text-lg font-semibold text-[var(--claude-text-100)]">
          学生端偏好
        </h3>
        <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
          这里会决定登录后的默认入口，以及学生平台后续按学段分层的内容推荐。
        </p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]"
            htmlFor="profile-default-portal"
          >
            默认首页
          </label>
          <select
            className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
            id="profile-default-portal"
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
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
            当前默认入口：{getLearnerPortalLabel(defaultPortal)}
            {!canAccessStudio ? '（AI 工作台权限需管理员开通）' : ''}
          </p>
        </div>

        <div>
          <label
            className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]"
            htmlFor="profile-math-stage"
          >
            当前学段
          </label>
          <select
            className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
            id="profile-math-stage"
            onChange={(event) =>
              onMathStageChange(
                event.target.value === ''
                  ? null
                  : (event.target.value as Exclude<MathLearningStage, null>),
              )
            }
            value={mathStage ?? ''}
          >
            <option value="">未设置</option>
            {MATH_STAGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label
          className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]"
          htmlFor="profile-grade-level"
        >
          当前年级
        </label>
        <select
          className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none"
          disabled={!mathStage}
          id="profile-grade-level"
          onChange={(event) =>
            onGradeLevelChange(
              event.target.value === '' ? null : (event.target.value as GradeLevel),
            )
          }
          value={gradeLevel ?? ''}
        >
          <option value="">{mathStage ? '请选择年级' : '请先选择学段'}</option>
          {gradeOptions.map((option) => (
            <option key={option.value ?? 'none'} value={option.value ?? ''}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
