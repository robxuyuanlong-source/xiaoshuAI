'use client';

import { useState } from 'react';
import type {
  LearningPlanAssessment,
  LearningPlanAttempt,
  LearningPlanQuestion,
} from '@/lib/learningPlan';
import {
  createEmptyStructuredAnswer,
  getQuestionResponseFormat,
  isStructuredAnswerComplete,
  restoreStructuredAnswer,
  serializeStructuredAnswer,
  type StructuredAnswerValue,
} from '@/lib/assessmentResponseFormat';
import type { LongTaskKind } from '@/lib/longTaskProgress';
import { formatMathForMarkdown } from '@/lib/mathMarkdown';
import AiBoundaryNotice from './AiBoundaryNotice';
import LongTaskProgressNotice from './LongTaskProgressNotice';
import MarkdownContent from './MarkdownContent';
import StructuredAnswerInput from './StructuredAnswerInput';

interface StageAssessmentDialogProps {
  assessment: LearningPlanAssessment;
  attempt: LearningPlanAttempt | null;
  busyStartedAt?: number | null;
  busyTask?: LongTaskKind | null;
  isBusy?: boolean;
  isOpen: boolean;
  onAdvance?: (stageId: string) => void;
  onClose: () => void;
  onSubmit: (
    assessmentId: string,
    answers: Record<string, string>,
  ) => Promise<LearningPlanAttempt>;
}

const QUESTION_TYPE_LABELS: Record<LearningPlanQuestion['type'], string> = {
  application: '应用',
  concept: '概念',
  transfer: '迁移',
};

function createInitialAnswers(
  assessment: LearningPlanAssessment,
  attempt: LearningPlanAttempt | null,
) {
  return Object.fromEntries(
    assessment.questions.map((question) => {
      const format = getQuestionResponseFormat(question.responseFormat);
      return [
        question.id,
        restoreStructuredAnswer(format, attempt?.userAnswers[question.id]),
      ];
    }),
  );
}

function countAnsweredQuestions(
  questions: LearningPlanQuestion[],
  answers: Record<string, StructuredAnswerValue>,
) {
  return questions.filter((question) => {
    const format = getQuestionResponseFormat(question.responseFormat);
    return isStructuredAnswerComplete(
      format,
      answers[question.id] ?? createEmptyStructuredAnswer(format),
    );
  }).length;
}

export default function StageAssessmentDialog({
  assessment,
  attempt,
  busyStartedAt = null,
  busyTask = null,
  isBusy,
  isOpen,
  onAdvance,
  onClose,
  onSubmit,
}: StageAssessmentDialogProps) {
  const [answers, setAnswers] = useState<Record<string, StructuredAnswerValue>>(() =>
    createInitialAnswers(assessment, attempt),
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [latestAttempt, setLatestAttempt] = useState<LearningPlanAttempt | null>(attempt);
  const [feedback, setFeedback] = useState('');

  if (!isOpen) {
    return null;
  }

  const questions = assessment.questions;
  const questionCount = questions.length;
  const currentQuestion = questions[currentQuestionIndex] ?? null;
  const currentResponseFormat = currentQuestion
    ? getQuestionResponseFormat(currentQuestion.responseFormat)
    : null;
  const answeredCount = countAnsweredQuestions(questions, answers);
  const progressPercent =
    questionCount > 0 ? Math.round(((currentQuestionIndex + 1) / questionCount) * 100) : 0;
  const isFirstQuestion = currentQuestionIndex === 0;
  const isLastQuestion = currentQuestionIndex >= questionCount - 1;

  function updateAnswer(questionId: string, value: StructuredAnswerValue) {
    setAnswers((current) => ({
      ...current,
      [questionId]: value,
    }));
  }

  function applyAnswerStarter(value: string) {
    if (!currentQuestion) {
      return;
    }

    updateAnswer(currentQuestion.id, value);
  }

  async function handleSubmit() {
    try {
      setFeedback('');
      const serializedAnswers = Object.fromEntries(
        questions.map((question) => {
          const format = getQuestionResponseFormat(question.responseFormat);
          const value = answers[question.id] ?? createEmptyStructuredAnswer(format);
          return [question.id, serializeStructuredAnswer(format, value)];
        }),
      );
      const nextAttempt = await onSubmit(assessment.id, serializedAnswers);
      setLatestAttempt(nextAttempt);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : '阶段测评提交失败。');
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[var(--ui-overlay)] px-4 py-6">
      <div className="claude-card max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
              Assessment
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]">
              正式阶段测评
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              已改成一题一题作答。不会的题可以先跳过，或用“我还不确定”占位，最后再统一提交。
            </p>
          </div>
          <button
            className="claude-button-secondary rounded-full px-4 py-2 text-sm"
            disabled={isBusy}
            onClick={onClose}
            type="button"
          >
            关闭
          </button>
        </div>

        <div className="mt-5 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">
              {questionCount > 0
                ? `第 ${currentQuestionIndex + 1} / ${questionCount} 题`
                : '暂无题目'}
            </p>
            <p className="text-xs text-[var(--claude-text-500)]">
              已答 {answeredCount}/{questionCount}
            </p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--claude-bg-000)]">
            <div
              className="h-full rounded-full bg-[var(--claude-accent)] transition-[width] duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {currentQuestion ? (
          <section className="mt-4 rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              {QUESTION_TYPE_LABELS[currentQuestion.type]}题
            </p>
            <MarkdownContent
              className="mt-3 font-semibold leading-7"
              content={formatMathForMarkdown(currentQuestion.prompt)}
            />

            {currentResponseFormat?.kind === 'short_text' ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="claude-button-secondary rounded-full px-3 py-2 text-xs"
                  disabled={isBusy}
                  onClick={() => applyAnswerStarter('我还不确定，请根据这题给我一个提示。')}
                  type="button"
                >
                  我还不确定
                </button>
                <button
                  className="claude-button-secondary rounded-full px-3 py-2 text-xs"
                  disabled={isBusy}
                  onClick={() => applyAnswerStarter('我的判断是：')}
                  type="button"
                >
                  快速开头
                </button>
                <button
                  className="claude-button-secondary rounded-full px-3 py-2 text-xs"
                  disabled={isBusy}
                  onClick={() => applyAnswerStarter('我先跳过，最后再回来补。')}
                  type="button"
                >
                  先跳过
                </button>
              </div>
            ) : null}

            <StructuredAnswerInput
              disabled={isBusy}
              onChange={(value) => updateAnswer(currentQuestion.id, value)}
              question={currentQuestion}
              value={
                answers[currentQuestion.id] ??
                createEmptyStructuredAnswer(
                  getQuestionResponseFormat(currentQuestion.responseFormat),
                )
              }
            />
          </section>
        ) : (
          <p className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
            当前测评还没有题目，请关闭后重新生成正式测评。
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            className="claude-button-secondary rounded-[1.2rem] px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isBusy || isFirstQuestion}
            onClick={() => setCurrentQuestionIndex((current) => Math.max(0, current - 1))}
            type="button"
          >
            上一题
          </button>
          {!isLastQuestion ? (
            <button
              className="claude-button-primary rounded-[1.2rem] px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isBusy || questionCount === 0}
              onClick={() =>
                setCurrentQuestionIndex((current) =>
                  Math.min(questionCount - 1, current + 1),
                )
              }
              type="button"
            >
              下一题
            </button>
          ) : (
            <button
              className="claude-button-primary rounded-[1.2rem] px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isBusy || questionCount === 0}
              onClick={handleSubmit}
              type="button"
            >
              {isBusy ? '评分中...' : '提交正式测评'}
            </button>
          )}
          <button
            className="claude-button-secondary rounded-[1.2rem] px-5 py-3 text-sm"
            disabled={isBusy}
            onClick={onClose}
            type="button"
          >
            稍后再做
          </button>
          {latestAttempt?.result === 'pass' ? (
            <button
              className="claude-button-secondary rounded-[1.2rem] px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isBusy}
              onClick={() => onAdvance?.(assessment.stageId)}
              type="button"
            >
              直接进入下一阶段
            </button>
          ) : null}
        </div>

        {busyTask && busyStartedAt ? (
          <LongTaskProgressNotice
            className="mt-5"
            startedAt={busyStartedAt}
            task={busyTask}
          />
        ) : null}

        {latestAttempt ? (
          <section className="mt-6 rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--claude-text-100)]">评分结果</p>
                <p className="mt-1 text-xs text-[var(--claude-text-500)]">
                  总体分数：{Math.round(latestAttempt.evaluation.overallScore * 100)} / 100
                </p>
              </div>
              <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                {latestAttempt.result === 'pass'
                  ? '通过'
                  : latestAttempt.result === 'review'
                    ? '待巩固'
                    : '未通过'}
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-[var(--claude-text-500)]">
              {latestAttempt.evaluation.summary}
            </p>
            {latestAttempt.evaluation.nextActions.length > 0 ? (
              <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
                建议下一步：{latestAttempt.evaluation.nextActions.join('；')}
              </p>
            ) : null}
            <div className="mt-4 space-y-3">
              {latestAttempt.evaluation.objectives.map((objective) => (
                <div
                  className="rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-3"
                  key={objective.objectiveId}
                >
                  <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                    {objective.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--claude-text-500)]">
                    得分：{Math.round(objective.score * 100)} / 100
                  </p>
                  {objective.gaps.length > 0 ? (
                    <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">
                      待补强：{objective.gaps.join('；')}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <AiBoundaryNotice className="mt-5" scene="assessment" />

        {feedback ? (
          <p className="mt-4 text-sm leading-6 text-[var(--claude-danger)]">{feedback}</p>
        ) : null}
      </div>
    </div>
  );
}
