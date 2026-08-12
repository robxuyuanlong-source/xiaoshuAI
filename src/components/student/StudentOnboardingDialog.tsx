'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { AppUser } from '@/lib/authTypes';
import {
  FOUNDATION_LEVEL_OPTIONS,
  hasCompleteAdultProfile,
  LEARNING_DIRECTION_OPTIONS,
  type FoundationLevel,
  type LearningDirection,
} from '@/lib/learningProfile';

interface StudentOnboardingDialogProps {
  currentUser: Pick<
    AppUser,
    'adultConfirmedAt' | 'displayName' | 'foundationLevel' | 'goalContext' | 'learningDirection'
  >;
}

const SELF_ASSESSMENTS = [
  { key: 'conceptConfidence', label: '我能用自己的话解释相关核心概念' },
  { key: 'practiceFluency', label: '我能稳定完成常规练习或基础任务' },
  { key: 'transferConfidence', label: '我能把知识迁移到变式或真实问题' },
] as const;

export default function StudentOnboardingDialog({ currentUser }: StudentOnboardingDialogProps) {
  const router = useRouter();
  const profileComplete = hasCompleteAdultProfile(currentUser);
  const [isOpen, setIsOpen] = useState(!profileComplete);
  const [adultConfirmed, setAdultConfirmed] = useState(Boolean(currentUser.adultConfirmedAt));
  const [foundationLevel, setFoundationLevel] = useState<FoundationLevel | null>(currentUser.foundationLevel);
  const [learningDirection, setLearningDirection] = useState<LearningDirection | null>(currentUser.learningDirection);
  const [goal, setGoal] = useState(currentUser.goalContext ?? '');
  const [answers, setAnswers] = useState({
    conceptConfidence: 1,
    practiceFluency: 1,
    transferConfidence: 1,
  });
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();
  const firstFieldRef = useRef<HTMLSelectElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // The onboarding is blocking, so move keyboard focus into it and keep the
    // obscured page from scrolling independently on small screens.
    const previousOverflow = document.body.style.overflow;
    const background = document.querySelector('main');
    const previousBackgroundInert = background?.inert ?? false;
    const previousBackgroundAriaHidden = background?.getAttribute('aria-hidden') ?? null;
    document.body.style.overflow = 'hidden';
    if (background) {
      background.inert = true;
      background.setAttribute('aria-hidden', 'true');
    }
    firstFieldRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      if (background) {
        background.inert = previousBackgroundInert;
        if (previousBackgroundAriaHidden === null) background.removeAttribute('aria-hidden');
        else background.setAttribute('aria-hidden', previousBackgroundAriaHidden);
      }
    };
  }, [isOpen]);

  function keepFocusInsideDialog(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key !== 'Tab') return;

    const controls = formRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!controls?.length) return;

    const firstControl = controls[0];
    const lastControl = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === firstControl) {
      event.preventDefault();
      lastControl.focus();
    } else if (!event.shiftKey && document.activeElement === lastControl) {
      event.preventDefault();
      firstControl.focus();
    }
  }

  if (!isOpen) return null;

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/diagnostics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            adultConfirmed,
            answers,
            foundationLevel,
            goal,
            learningDirection,
          }),
        });
        const payload = await response.json() as { error?: string };
        if (!response.ok) throw new Error(payload.error || '保存成人学习档案失败。');
        setIsOpen(false);
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '保存成人学习档案失败。');
      }
    });
  }

  const canSubmit = adultConfirmed && foundationLevel && learningDirection && goal.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[var(--ui-overlay)] px-4 py-6">
      <form
        aria-describedby="adult-onboarding-description"
        aria-labelledby="adult-onboarding-title"
        aria-modal="true"
        className="claude-card max-h-[calc(100vh-3rem)] w-full max-w-2xl overflow-y-auto rounded-lg p-5 sm:p-6"
        onKeyDown={keepFocusInsideDialog}
        onSubmit={handleSave}
        ref={formRef}
        role="dialog"
      >
        <p className="text-xs font-semibold uppercase text-[var(--claude-accent)]">首次设置 · 第 1 步，共 3 步</p>
        <h2 className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]" id="adult-onboarding-title">
          先确认你的自学起点
        </h2>
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-300)]" id="adult-onboarding-description">
          {currentUser.displayName}，这些信息只用于生成基线诊断。保存后，下一步会在首页制定具体学习目标；自评不代表考试成绩。
        </p>

        <ol aria-label="首次使用流程" className="mt-5 grid gap-2 text-xs sm:grid-cols-3">
          <li aria-current="step" className="rounded-lg bg-[var(--claude-accent-soft)] px-3 py-2 font-semibold text-[var(--claude-accent)]">1. 确认起点</li>
          <li className="rounded-lg bg-[var(--claude-bg-100)] px-3 py-2 text-[var(--claude-text-500)]">2. 制定学习目标</li>
          <li className="rounded-lg bg-[var(--claude-bg-100)] px-3 py-2 text-[var(--claude-text-500)]">3. 开始阶段学习</li>
        </ol>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-[var(--claude-text-300)]" htmlFor="onboarding-foundation-level">
            当前基础
            <select className="mt-2 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3" id="onboarding-foundation-level" name="foundationLevel" onChange={(event) => setFoundationLevel(event.target.value as FoundationLevel)} ref={firstFieldRef} required value={foundationLevel ?? ''}>
              <option value="">请选择</option>
              {FOUNDATION_LEVEL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-[var(--claude-text-300)]" htmlFor="onboarding-learning-direction">
            学习方向
            <select className="mt-2 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3" id="onboarding-learning-direction" name="learningDirection" onChange={(event) => setLearningDirection(event.target.value as LearningDirection)} required value={learningDirection ?? ''}>
              <option value="">请选择</option>
              {LEARNING_DIRECTION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>

        <label className="mt-4 block text-sm font-medium text-[var(--claude-text-300)]" htmlFor="onboarding-goal-context">
          长期方向与使用场景
          <textarea aria-describedby="onboarding-goal-hint" className="mt-2 min-h-24 w-full rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 leading-7" id="onboarding-goal-context" maxLength={240} name="goalContext" onChange={(event) => setGoal(event.target.value)} placeholder="例如：工作中需要独立阅读 A/B 测试报告。" required value={goal} />
        </label>
        <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]" id="onboarding-goal-hint">这里只记录长期方向，下一步再制定有时间范围和通过标准的学习目标。</p>

        <fieldset className="mt-5 space-y-4">
          <legend className="text-sm font-semibold text-[var(--claude-text-100)]">基线自评（0 表示尚未接触，3 表示能够独立完成）</legend>
          {SELF_ASSESSMENTS.map((item) => (
            <label className="block text-sm text-[var(--claude-text-300)]" key={item.key}>
              <span className="flex justify-between gap-4"><span>{item.label}</span><strong>{answers[item.key]} / 3</strong></span>
              <input aria-label={`${item.label}，当前 ${answers[item.key]} 分`} className="mt-2 w-full" max="3" min="0" name={item.key} onChange={(event) => setAnswers((current) => ({ ...current, [item.key]: Number(event.target.value) }))} step="1" type="range" value={answers[item.key]} />
            </label>
          ))}
        </fieldset>

        {!currentUser.adultConfirmedAt ? (
          <label className="mt-5 flex min-h-11 items-start gap-3 rounded-lg border border-[color:var(--claude-border)] p-3 text-sm leading-6 text-[var(--claude-text-300)]">
            <input checked={adultConfirmed} className="mt-1 h-5 w-5 shrink-0" name="adultConfirmed" onChange={(event) => setAdultConfirmed(event.target.checked)} required type="checkbox" />
            <span>我确认已年满 18 周岁，并知悉这是 AI 辅助学习系统，重要结论需要自行核验。</span>
          </label>
        ) : null}

        {feedback ? <p className="mt-4 text-sm text-[var(--claude-danger)]" role="alert">{feedback}</p> : null}
        <button className="claude-button-primary mt-5 min-h-11 w-full rounded-lg px-5 py-3 text-sm font-semibold disabled:opacity-60" disabled={isPending || !canSubmit} type="submit">
          {isPending ? '正在生成基线诊断...' : '保存起点，下一步制定学习目标'}
        </button>
      </form>
    </div>
  );
}
