'use client';

import { useEffect, useRef, useState } from 'react';
import type { GradeLevel, MathLearningStage } from '@/lib/authTypes';
import type { LearningPlanDraft } from '@/lib/learningPlan';
import type { LearningPlanGenerationInput } from '@/lib/learningPlanPrompts';
import { toLearningPlanGenerationKnowledgePoint } from '@/lib/learningPlanGeneration';
import {
  getDefaultKnowledgePointForGrade,
  getMathKnowledgePointById,
  resolveDefaultKnowledgeGrade,
  type KnownGradeLevel,
  type MathKnowledgePoint,
} from '@/lib/mathKnowledgeCatalog';
import type { LongTaskKind } from '@/lib/longTaskProgress';
import LearningPlanKnowledgeSelector from './LearningPlanKnowledgeSelector';
import LearningPlanDraftPreview from './LearningPlanDraftPreview';
import LearningPlanStudyContextFields, {
  learningPlanFieldClass,
} from './LearningPlanStudyContextFields';
import LongTaskProgressNotice from './LongTaskProgressNotice';

interface LearningPlanComposerDialogProps {
  busyStartedAt?: number | null;
  busyTask?: LongTaskKind | null;
  canCreateCustomPlan?: boolean;
  initialGradeLevel?: GradeLevel;
  initialKnowledgePointId?: string | null;
  initialMathStage?: MathLearningStage;
  initialGoal?: string | null;
  initialDiagnosticSummary?: string | null;
  isBusy?: boolean;
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (input: LearningPlanGenerationInput) => Promise<LearningPlanDraft>;
  onSave: (draft: LearningPlanDraft) => Promise<void>;
}

type ComposerStep = 'setup' | 'preview';
type SlideDirection = 'back' | 'forward';

function buildGoalFromKnowledgePoint(
  knowledgePoint: MathKnowledgePoint,
  learningNeed: string,
) {
  const trimmedNeed = learningNeed.trim();
  const baseGoal = `我想学习${knowledgePoint.gradeLabel}数学「${knowledgePoint.title}」：${knowledgePoint.description}`;

  return trimmedNeed
    ? `${baseGoal}这次重点是：${trimmedNeed}`
    : `${baseGoal}能够独立完成对应基础题和变式题。`;
}

export default function LearningPlanComposerDialog({
  busyStartedAt = null,
  busyTask = null,
  canCreateCustomPlan = true,
  initialGradeLevel = null,
  initialKnowledgePointId = null,
  initialMathStage = null,
  initialGoal = null,
  initialDiagnosticSummary = null,
  isBusy,
  isOpen,
  onClose,
  onGenerate,
  onSave,
}: LearningPlanComposerDialogProps) {
  const initialPoint = getMathKnowledgePointById(initialKnowledgePointId);
  const initialSelectedGradeLevel =
    initialPoint?.gradeLevel ?? resolveDefaultKnowledgeGrade(initialGradeLevel, initialMathStage);
  const [selectedGradeLevel, setSelectedGradeLevel] =
    useState<KnownGradeLevel>(initialSelectedGradeLevel);
  const [selectedKnowledgePointId, setSelectedKnowledgePointId] = useState(
    initialPoint?.id ?? getDefaultKnowledgePointForGrade(initialSelectedGradeLevel)?.id ?? '',
  );
  const [learningNeed, setLearningNeed] = useState(initialGoal ?? '');
  const [currentLevel, setCurrentLevel] = useState(initialDiagnosticSummary ?? '');
  const [timeline, setTimeline] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('6');
  const [materialsSummary, setMaterialsSummary] = useState('');
  const [examFocus, setExamFocus] = useState(false);
  const [draft, setDraft] = useState<LearningPlanDraft | null>(null);
  const [feedback, setFeedback] = useState('');
  const [step, setStep] = useState<ComposerStep>('setup');
  const [slideDirection, setSlideDirection] = useState<SlideDirection>('forward');
  const goalFieldRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const selectedKnowledgePoint =
    getMathKnowledgePointById(selectedKnowledgePointId) ??
    getDefaultKnowledgePointForGrade(selectedGradeLevel);
  const isGenerateDisabled =
    isBusy || (canCreateCustomPlan ? !learningNeed.trim() : !selectedKnowledgePoint);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && step === 'setup') goalFieldRef.current?.focus();
  }, [isOpen, step]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isBusy) onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isBusy, isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleGradeLevelChange(gradeLevel: KnownGradeLevel) {
    setSelectedGradeLevel(gradeLevel);
    setSelectedKnowledgePointId(getDefaultKnowledgePointForGrade(gradeLevel)?.id ?? '');
  }

  function keepFocusInsideDialog(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab') return;

    const controls = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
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

  async function handleGenerate() {
    const trimmedNeed = learningNeed.trim();
    if (canCreateCustomPlan && !trimmedNeed) {
      setFeedback('请输入学习计划目标。');
      return;
    }

    if (!canCreateCustomPlan && !selectedKnowledgePoint) {
      setFeedback('请先选择一个知识点。');
      return;
    }

    try {
      setFeedback('');
      const input: LearningPlanGenerationInput = {
        currentLevel,
        diagnosticSummary: initialDiagnosticSummary,
        examFocus,
        goal: trimmedNeed,
        knowledgePoint: null,
        materialsSummary,
        timeline,
        weeklyHours: weeklyHours ? Number(weeklyHours) : null,
      };

      if (!canCreateCustomPlan && selectedKnowledgePoint) {
        input.goal = buildGoalFromKnowledgePoint(selectedKnowledgePoint, learningNeed);
        input.knowledgePoint = toLearningPlanGenerationKnowledgePoint(selectedKnowledgePoint);
      }

      const nextDraft = await onGenerate(input);
      setDraft(nextDraft);
      setSlideDirection('forward');
      setStep('preview');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : '学习计划生成失败。');
    }
  }

  function handleBackToSetup() {
    setFeedback('');
    setSlideDirection('back');
    setStep('setup');
  }

  async function handleSave() {
    if (!draft) {
      return;
    }

    try {
      setFeedback('');
      await onSave(draft);
      onClose();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : '学习计划保存失败。');
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-x-hidden overflow-y-auto bg-[var(--ui-overlay)] px-4 py-5 sm:items-center sm:py-8">
      <div
        aria-describedby="learning-plan-dialog-description"
        aria-labelledby="learning-plan-dialog-title"
        aria-modal="true"
        className={[
          'claude-card relative max-h-[calc(100vh-2.5rem)] w-full overflow-x-hidden overflow-y-auto rounded-lg p-5 transition-[max-width] duration-200 sm:p-6',
          step === 'preview' ? 'max-w-2xl' : 'max-w-xl',
        ].join(' ')}
        onKeyDown={keepFocusInsideDialog}
        ref={dialogRef}
        role="dialog"
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
                成人学习计划助手
              </p>
              <h2
                className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[var(--claude-text-100)]"
                id="learning-plan-dialog-title"
              >
                {canCreateCustomPlan ? '输入目标，计划交给 AI 拆' : '先选知识点，计划交给 AI 拆'}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--claude-text-500)]" id="learning-plan-dialog-description">
                {canCreateCustomPlan
                  ? '根据你的能力目标、基线诊断和可投入时间，生成可验证的阶段式学习计划。'
                  : '如果从知识目录进入，系统会把该主题与前置关系带入计划。'}
              </p>
            </div>
            <button
              className="claude-button-secondary shrink-0 rounded-full px-4 py-2 text-sm"
              disabled={isBusy}
              onClick={onClose}
              type="button"
            >
              关闭
            </button>
          </div>

          <div className="mt-6 overflow-hidden">
            {step === 'setup' ? (
              <form
                className={[
                  'min-w-0 space-y-5',
                  slideDirection === 'back'
                    ? 'learning-plan-step-back'
                    : 'learning-plan-step-forward',
                ].join(' ')}
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleGenerate();
                }}
              >
                {canCreateCustomPlan ? (
                  <section className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
                    <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                      成人自学目标
                    </p>
                    <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                      描述要解决的真实问题或要达到的能力水平，AI 会按阶段拆解并给出通过标准。
                    </p>
                  </section>
                ) : (
                  <LearningPlanKnowledgeSelector
                    onGradeLevelChange={handleGradeLevelChange}
                    onKnowledgePointSelect={(knowledgePoint) =>
                      setSelectedKnowledgePointId(knowledgePoint.id)
                    }
                    selectedGradeLevel={selectedGradeLevel}
                    selectedKnowledgePointId={selectedKnowledgePoint?.id ?? selectedKnowledgePointId}
                  />
                )}

                <div>
                  <label
                    className="mb-2 block text-sm font-semibold text-[var(--claude-text-300)]"
                    htmlFor="learning-plan-need"
                  >
                    {canCreateCustomPlan ? '学习计划目标' : '这次想重点解决什么？（选填）'}
                  </label>
                  <textarea
                    className={`${learningPlanFieldClass} min-h-[88px] resize-y text-base leading-7`}
                    id="learning-plan-need"
                    name="learningGoal"
                    onChange={(event) => setLearningNeed(event.target.value)}
                    placeholder={
                      canCreateCustomPlan
                        ? '例如：为新员工设计 4 周产品知识训练计划，覆盖业务背景、核心流程和上手练习。'
                        : '例如：概念能听懂，但应用题一变式就不知道从哪一步开始。'
                    }
                    ref={goalFieldRef}
                    required={canCreateCustomPlan}
                    value={learningNeed}
                  />
                </div>

                <LearningPlanStudyContextFields
                  currentLevel={currentLevel}
                  examFocus={examFocus}
                  materialsSummary={materialsSummary}
                  onCurrentLevelChange={setCurrentLevel}
                  onExamFocusChange={setExamFocus}
                  onMaterialsSummaryChange={setMaterialsSummary}
                  onTimelineChange={setTimeline}
                  onWeeklyHoursChange={setWeeklyHours}
                  timeline={timeline}
                  weeklyHours={weeklyHours}
                />

                <button
                  className="claude-button-primary w-full rounded-[1.2rem] px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={isGenerateDisabled}
                  type="submit"
                >
                  {isBusy
                    ? '正在拆成阶段...'
                    : draft
                      ? '按这些输入重新生成'
                      : '让 AI 拆成阶段计划'}
                </button>

                {!draft ? (
                  <section className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
                    <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                      生成后会滑到草案页，不会直接覆盖当前学习。
                    </p>
                    <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                      草案会包含阶段目标、每阶段动作和通过标准；确认后才启用第一阶段。
                    </p>
                  </section>
                ) : null}
              </form>
            ) : draft ? (
              <section className="learning-plan-step-forward min-w-0">
                <LearningPlanDraftPreview
                  draft={draft}
                  isBusy={isBusy}
                  onBack={handleBackToSetup}
                  onSave={handleSave}
                />
              </section>
            ) : null}
          </div>

          {busyTask && busyStartedAt ? (
            <LongTaskProgressNotice
              className="mt-4"
              startedAt={busyStartedAt}
              task={busyTask}
            />
          ) : null}

          {feedback ? (
            <p aria-live="polite" className="mt-4 rounded-lg bg-[var(--claude-danger-soft)] px-4 py-3 text-sm leading-6 text-[var(--claude-danger)]" role="alert">
              {feedback}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
