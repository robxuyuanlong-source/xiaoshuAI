'use client';

import { useState } from 'react';
import {
  type LearningPlan,
  type LearningPlanAssessment,
  type LearningPlanAttempt,
  type LearningPlanStage,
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
import LongTaskProgressNotice from '@/components/LongTaskProgressNotice';
import MarkdownContent from '@/components/MarkdownContent';
import StructuredAnswerInput from '@/components/StructuredAnswerInput';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import StudentEmptyState from './StudentEmptyState';

interface StudentAssessmentSectionProps {
  assessment: LearningPlanAssessment | null;
  busyStartedAt?: number | null;
  busyTask?: LongTaskKind | null;
  currentStage: LearningPlanStage | null;
  feedback: string;
  isPlanBusy: boolean;
  latestAttempt: LearningPlanAttempt | null;
  onAdvanceStage: () => Promise<void>;
  onGenerateAssessment: () => Promise<void>;
  onSubmitAssessment: (answers: Record<string, string>) => Promise<void>;
  plan: LearningPlan | null;
  studentTheme?: StudentAgeTheme;
}

export default function StudentAssessmentSection({
  assessment,
  busyStartedAt = null,
  busyTask = null,
  currentStage,
  feedback,
  isPlanBusy,
  latestAttempt,
  onAdvanceStage,
  onGenerateAssessment,
  onSubmitAssessment,
  plan,
  studentTheme = 'teen',
}: StudentAssessmentSectionProps) {
  const isJunior = studentTheme === 'junior';
  const isSenior = studentTheme === 'senior';
  return (
    <div className={isSenior ? 'student-content-section' : 'claude-card rounded-[2rem] p-6'}>
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">
        {isJunior ? '当前这一关练习区' : '当前阶段练习区'}
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        {isJunior
          ? '这里可以直接做这一关的小检查：生成题目、填写答案、看结果，过关后再去下一关。'
          : '这里承接成人自学的阶段测评：可以生成测评、填写答案、查看证据，并在通过后推进下一阶段。'}
      </p>

      {!plan || !currentStage ? (
        <StudentEmptyState
          actionHref="/student"
          actionLabel={isJunior ? '回首页创建计划' : '回首页制定学习目标'}
          description={isJunior
            ? '先创建学习计划，再来完成这一关的练习和小检查。'
            : '先制定学习目标并生成阶段计划，之后可以在这里完成练习、查看证据并推进阶段。'}
          title={isJunior ? '还没有可练习的关卡' : '还没有可测评的阶段'}
        />
      ) : (
        <div className="mt-6 space-y-5">
          <div className="rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
              {isJunior ? '当前这一关' : '当前阶段'}
            </p>
            <p className="mt-3 text-xl font-semibold text-[var(--claude-text-100)]">
              第 {currentStage.stageIndex + 1} {isJunior ? '关' : '阶段'} · {currentStage.title}
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
              {currentStage.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {currentStage.objectives.map((objective) => (
                <span
                  className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                  key={objective.id}
                >
                  {objective.title}
                </span>
              ))}
            </div>
          </div>

          {!assessment ? (
            <div className="rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
              <p className="text-base font-semibold text-[var(--claude-text-100)]">
                {isJunior ? '还没有生成这一关的小检查' : '还没有生成阶段测评'}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
                {isJunior
                  ? '我会根据这一关的目标生成一组小题，先看看你是不是真的把这一关听懂了。'
                  : '我会根据当前阶段目标生成一组概念题、应用题或迁移题，先用这组题检查你是否真的理解了这一阶段。'}
              </p>
              <button
                className="claude-button-primary mt-5 rounded-full px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
                disabled={isPlanBusy}
                onClick={() => void onGenerateAssessment()}
                type="button"
              >
                {isPlanBusy ? '生成中...' : isJunior ? '生成这一关小检查' : '生成阶段测评'}
              </button>
              {busyTask && busyStartedAt ? (
                <LongTaskProgressNotice
                  className="mt-4"
                  startedAt={busyStartedAt}
                  task={busyTask}
                />
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <button
                  className="claude-button-secondary rounded-full px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={isPlanBusy}
                  onClick={() => void onGenerateAssessment()}
                  type="button"
                >
                  重新生成测评
                </button>
                {latestAttempt?.result === 'pass' && currentStage.status !== 'passed' ? (
                  <button
                    className="claude-button-secondary rounded-full px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={isPlanBusy}
                    onClick={() => void onAdvanceStage()}
                    type="button"
                  >
                    {isJunior ? '进入下一关' : '进入下一阶段'}
                  </button>
                ) : null}
              </div>

              {busyTask && busyStartedAt ? (
                <LongTaskProgressNotice startedAt={busyStartedAt} task={busyTask} />
              ) : null}

              <AssessmentWorkspace
                assessment={assessment}
                attempt={latestAttempt}
                isBusy={isPlanBusy}
                key={`${assessment.id}-${latestAttempt?.id ?? 'fresh'}`}
                onSubmit={onSubmitAssessment}
                studentTheme={studentTheme}
              />

              {latestAttempt ? (
                <section className="rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-[var(--claude-text-100)]">
                        {isJunior ? '最近闯关结果' : '最近评分结果'}
                      </p>
                      <p className="mt-2 text-sm text-[var(--claude-text-500)]">
                        总分：{Math.round(latestAttempt.evaluation.overallScore * 100)} / 100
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
                  <p className="mt-4 text-sm leading-7 text-[var(--claude-text-500)]">
                    {latestAttempt.evaluation.summary}
                  </p>
                  {latestAttempt.evaluation.nextActions.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      {latestAttempt.evaluation.nextActions.map((action) => (
                        <p
                          className="rounded-[1rem] bg-[var(--claude-bg-000)] px-3 py-3 text-sm leading-6 text-[var(--claude-text-500)]"
                          key={action}
                        >
                          {action}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </section>
              ) : null}
            </div>
          )}

          {feedback ? <p className="text-sm text-[var(--claude-danger)]" role="alert">{feedback}</p> : null}
        </div>
      )}
    </div>
  );
}

function AssessmentWorkspace({
  assessment,
  attempt,
  isBusy,
  onSubmit,
  studentTheme = 'teen',
}: {
  assessment: LearningPlanAssessment;
  attempt: LearningPlanAttempt | null;
  isBusy: boolean;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
  studentTheme?: StudentAgeTheme;
}) {
  const isJunior = studentTheme === 'junior';
  const [answers, setAnswers] = useState<Record<string, StructuredAnswerValue>>(() =>
    Object.fromEntries(
      assessment.questions.map((question) => {
        const format = getQuestionResponseFormat(question.responseFormat);
        return [
          question.id,
          restoreStructuredAnswer(format, attempt?.userAnswers[question.id]),
        ];
      }),
    ),
  );
  const answeredCount = assessment.questions.filter((question) => {
    const format = getQuestionResponseFormat(question.responseFormat);
    return isStructuredAnswerComplete(
      format,
      answers[question.id] ?? createEmptyStructuredAnswer(format),
    );
  }).length;

  function updateAnswer(questionId: string, value: StructuredAnswerValue) {
    setAnswers((current) => ({
      ...current,
      [questionId]: value,
    }));
  }

  function submitAnswers() {
    const serializedAnswers = Object.fromEntries(
      assessment.questions.map((question) => {
        const format = getQuestionResponseFormat(question.responseFormat);
        const value = answers[question.id] ?? createEmptyStructuredAnswer(format);
        return [question.id, serializeStructuredAnswer(format, value)];
      }),
    );

    void onSubmit(serializedAnswers);
  }

  return (
    <>
      <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">
              {isJunior ? '这一关答题卡' : '结构化答题卡'}
            </p>
            <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">
              {isJunior
                ? '直接点一点击、填一填就可以，只有很少的题需要写一句话。'
                : '直接点选或填关键数值即可，只有短答题需要写一句话。'}
            </p>
          </div>
          <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px]">
            已答 {answeredCount}/{assessment.questions.length}
          </span>
        </div>
      </div>
      <button
        className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70"
        disabled={isBusy}
        onClick={submitAnswers}
        type="button"
      >
        {isBusy ? '提交中...' : isJunior ? '提交这一关' : '提交当前测评'}
      </button>
      {assessment.questions.map((question, index) => (
        <section
          className="rounded-[1.5rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5"
          key={`${assessment.id}-${attempt?.id ?? 'fresh'}-${question.id}`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
            第 {index + 1} 题 · {question.type}
          </p>
          <MarkdownContent
            className="mt-3 font-semibold leading-7"
            content={formatMathForMarkdown(question.prompt)}
          />
          <StructuredAnswerInput
            disabled={isBusy}
            onChange={(value) => updateAnswer(question.id, value)}
            question={question}
            value={
              answers[question.id] ??
              createEmptyStructuredAnswer(
                getQuestionResponseFormat(question.responseFormat),
              )
            }
          />
        </section>
      ))}
    </>
  );
}
