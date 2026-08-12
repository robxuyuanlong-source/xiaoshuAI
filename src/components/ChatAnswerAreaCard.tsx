'use client';

import { useMemo, useState } from 'react';
import MarkdownContent from './MarkdownContent';
import StructuredAnswerInput from './StructuredAnswerInput';
import {
  createEmptyStructuredAnswer,
  getQuestionResponseFormat,
  isStructuredAnswerComplete,
  type StructuredAnswerValue,
} from '@/lib/assessmentResponseFormat';
import {
  formatChatAnswerAreaSubmission,
  type ChatAnswerAreaSubmission,
  type ChatAnswerArea,
} from '@/lib/chatAnswerArea';
import { formatMathForMarkdown } from '@/lib/mathMarkdown';

interface ChatAnswerAreaCardProps {
  answerArea: ChatAnswerArea;
  disabled?: boolean;
  onSubmit?: (content: string | ChatAnswerAreaSubmission) => void;
}

function createInitialAnswers(answerArea: ChatAnswerArea) {
  return Object.fromEntries(
    answerArea.items.map((item) => {
      const format = getQuestionResponseFormat(item.responseFormat);
      return [item.id, createEmptyStructuredAnswer(format)];
    }),
  ) as Record<string, StructuredAnswerValue>;
}

export default function ChatAnswerAreaCard({
  answerArea,
  disabled,
  onSubmit,
}: ChatAnswerAreaCardProps) {
  const [answers, setAnswers] = useState<Record<string, StructuredAnswerValue>>(() =>
    createInitialAnswers(answerArea),
  );
  const isContinueOnly = answerArea.items.every(
    (item) => getQuestionResponseFormat(item.responseFormat).kind === 'continue',
  );
  const answeredCount = useMemo(
    () =>
      answerArea.items.filter((item) => {
        const format = getQuestionResponseFormat(item.responseFormat);
        return isStructuredAnswerComplete(
          format,
          answers[item.id] ?? createEmptyStructuredAnswer(format),
        );
      }).length,
    [answerArea.items, answers],
  );

  function updateAnswer(itemId: string, value: StructuredAnswerValue) {
    setAnswers((current) => ({
      ...current,
      [itemId]: value,
    }));
  }

  function handleSubmit() {
    onSubmit?.(formatChatAnswerAreaSubmission(answerArea, answers));
  }

  return (
    <section className="answer-area-card rounded-[1.6rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--claude-accent)]">
            学生答题区
          </p>
          <h3 className="mt-2 text-lg font-semibold text-[var(--claude-text-100)]">
            {answerArea.title}
          </h3>
          {answerArea.description ? (
            <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
              {answerArea.description}
            </p>
          ) : null}
        </div>
        <span className="claude-accent-pill shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold">
          {isContinueOnly ? '可继续' : `已答 ${answeredCount}/${answerArea.items.length}`}
        </span>
      </div>

      {isContinueOnly ? (
        <div className="mt-5 rounded-[1.3rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
          不需要填写答案。确认已经完成这一段后，直接点击按钮进入下一步。
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {answerArea.items.map((item, index) => (
            <article
              className="rounded-[1.3rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4"
              key={item.id}
            >
              <p className="text-xs font-semibold text-[var(--claude-text-500)]">
                第 {index + 1} 题
              </p>
              <MarkdownContent
                className="mt-2 font-semibold leading-7"
                content={formatMathForMarkdown(item.prompt)}
              />
              <StructuredAnswerInput
                disabled={disabled}
                onChange={(value) => updateAnswer(item.id, value)}
                question={item}
                value={
                  answers[item.id] ??
                  createEmptyStructuredAnswer(
                    getQuestionResponseFormat(item.responseFormat),
                  )
                }
              />
            </article>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          disabled={disabled || !onSubmit || (!isContinueOnly && answeredCount === 0)}
          onClick={handleSubmit}
          type="button"
        >
          {answerArea.submitLabel}
        </button>
        <p className="text-xs leading-5 text-[var(--claude-text-500)]">
          {isContinueOnly
            ? '不用再回到底部聊天框；点击后会让晓数继续推进。'
            : '不用再回到底部聊天框；提交后会自动发送给晓数批改。'}
        </p>
      </div>
    </section>
  );
}
