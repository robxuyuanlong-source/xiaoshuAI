'use client';

import type { AppPortal } from '@/lib/authTypes';
import {
  FOUNDATION_LEVEL_OPTIONS,
  LEARNING_DIRECTION_OPTIONS,
  type FoundationLevel,
  type LearningDirection,
} from '@/lib/learningProfile';
import { LEARNER_PORTAL_OPTIONS } from '@/lib/userPreferences';

interface AdultLearningProfileFieldsProps {
  canAccessStudio: boolean;
  defaultPortal: Exclude<AppPortal, 'admin'>;
  foundationLevel: FoundationLevel | null;
  goalContext: string | null;
  learningDirection: LearningDirection | null;
  onDefaultPortalChange: (value: Exclude<AppPortal, 'admin'>) => void;
  onFoundationLevelChange: (value: FoundationLevel | null) => void;
  onGoalContextChange: (value: string) => void;
  onLearningDirectionChange: (value: LearningDirection | null) => void;
}

export default function AdultLearningProfileFields(props: AdultLearningProfileFieldsProps) {
  return (
    <section className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
      <h3 className="text-lg font-semibold text-[var(--claude-text-100)]">成人学习档案</h3>
      <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
        计划生成和个人报告会优先使用这些信息，不再按学段或年级推断。
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[var(--claude-text-300)]">
          当前基础
          <select className="mt-2 min-h-11 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4" onChange={(event) => props.onFoundationLevelChange((event.target.value || null) as FoundationLevel | null)} value={props.foundationLevel ?? ''}>
            <option value="">未设置</option>
            {FOUNDATION_LEVEL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-[var(--claude-text-300)]">
          学习方向
          <select className="mt-2 min-h-11 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4" onChange={(event) => props.onLearningDirectionChange((event.target.value || null) as LearningDirection | null)} value={props.learningDirection ?? ''}>
            <option value="">未设置</option>
            {LEARNING_DIRECTION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium text-[var(--claude-text-300)]">
        能力目标与使用场景
        <textarea className="mt-2 min-h-24 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 leading-7" maxLength={240} onChange={(event) => props.onGoalContextChange(event.target.value)} value={props.goalContext ?? ''} />
      </label>
      <label className="mt-4 block text-sm font-medium text-[var(--claude-text-300)]">
        默认首页
        <select className="mt-2 min-h-11 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4" onChange={(event) => props.onDefaultPortalChange(event.target.value === 'studio' ? 'studio' : 'student')} value={props.defaultPortal}>
          {LEARNER_PORTAL_OPTIONS.map((option) => <option disabled={option.value === 'studio' && !props.canAccessStudio} key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
    </section>
  );
}
