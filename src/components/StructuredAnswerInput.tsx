'use client';

import MarkdownContent from './MarkdownContent';
import {
  getQuestionResponseFormat,
  type AssessmentResponseFormat,
  type StructuredAnswerValue,
} from '@/lib/assessmentResponseFormat';
import { formatMathForMarkdown } from '@/lib/mathMarkdown';
import MathExpressionInput from './MathExpressionInput';

interface StructuredAnswerQuestion {
  prompt: string;
  responseFormat: AssessmentResponseFormat | null;
}

interface StructuredAnswerInputProps {
  disabled?: boolean;
  onChange: (value: StructuredAnswerValue) => void;
  question: StructuredAnswerQuestion;
  value: StructuredAnswerValue;
}

function getKindLabel(kind: string) {
  switch (kind) {
    case 'continue':
      return '继续';
    case 'single_choice':
      return '单选';
    case 'multiple_choice':
      return '多选';
    case 'true_false':
      return '判断';
    case 'fill_blank':
      return '填空';
    case 'numeric':
      return '数值';
    default:
      return '短答';
  }
}

function getTextValue(value: StructuredAnswerValue) {
  return typeof value === 'string' ? value : '';
}

function getObjectValue(value: StructuredAnswerValue) {
  return value && !Array.isArray(value) && typeof value === 'object' ? value : {};
}

function OptionLabel({
  id,
  label,
}: {
  id: string;
  label: string;
}) {
  return (
    <>
      <span className="font-semibold">{id}</span>
      <span aria-hidden="true"> · </span>
      <MarkdownContent
        className="inline"
        content={formatMathForMarkdown(label)}
        inline
      />
    </>
  );
}

export default function StructuredAnswerInput({
  disabled,
  onChange,
  question,
  value,
}: StructuredAnswerInputProps) {
  const format = getQuestionResponseFormat(question.responseFormat);

  if (format.kind === 'continue') {
    return (
      <div className="mt-4 rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3 text-sm leading-6 text-[var(--claude-text-500)]">
        {getKindLabel(format.kind)} · 不需要填写答案，点击下方按钮继续。
      </div>
    );
  }

  if (format.kind === 'single_choice') {
    const selected = getTextValue(value);

    return (
      <div className="mt-4 space-y-3">
        <p className="text-xs font-semibold text-[var(--claude-text-500)]">
          {getKindLabel(format.kind)} · 点选一个答案
        </p>
        <div className="grid gap-2">
          {format.options?.map((option) => (
            <button
              className={[
                'rounded-[1rem] border px-4 py-3 text-left text-sm transition',
                selected === option.id
                  ? 'border-[var(--claude-accent)] bg-[var(--claude-bg-000)] text-[var(--claude-text-100)]'
                  : 'border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] text-[var(--claude-text-300)]',
              ].join(' ')}
              disabled={disabled}
              key={option.id}
              onClick={() => onChange(option.id)}
              type="button"
            >
              <OptionLabel id={option.id} label={option.label} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (format.kind === 'multiple_choice') {
    const selected = Array.isArray(value) ? value : [];

    return (
      <div className="mt-4 space-y-3">
        <p className="text-xs font-semibold text-[var(--claude-text-500)]">
          {getKindLabel(format.kind)} · 可选择多个答案
        </p>
        <div className="grid gap-2">
          {format.options?.map((option) => {
            const checked = selected.includes(option.id);

            return (
              <label
                className="flex items-start gap-3 rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm text-[var(--claude-text-300)]"
                key={option.id}
              >
                <input
                  checked={checked}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selected, option.id]
                        : selected.filter((item) => item !== option.id),
                    )
                  }
                  type="checkbox"
                />
                <span className="min-w-0">
                  <OptionLabel id={option.id} label={option.label} />
                </span>
              </label>
            );
          })}
        </div>
      </div>
    );
  }

  if (format.kind === 'true_false') {
    const selected = getTextValue(value);

    return (
      <div className="mt-4 space-y-3">
        <p className="text-xs font-semibold text-[var(--claude-text-500)]">
          {getKindLabel(format.kind)} · 选择正确或错误
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { id: 'true', label: '正确' },
            { id: 'false', label: '错误' },
          ].map((option) => (
            <button
              className={[
                'rounded-[1rem] border px-4 py-3 text-sm font-semibold transition',
                selected === option.id
                  ? 'border-[var(--claude-accent)] bg-[var(--claude-bg-000)] text-[var(--claude-text-100)]'
                  : 'border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] text-[var(--claude-text-300)]',
              ].join(' ')}
              disabled={disabled}
              key={option.id}
              onClick={() => onChange(option.id)}
              type="button"
            >
              <MarkdownContent
                content={formatMathForMarkdown(option.label)}
                inline
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (format.kind === 'fill_blank') {
    const values = getObjectValue(value);

    return (
      <div className="mt-4 space-y-3">
        <p className="text-xs font-semibold text-[var(--claude-text-500)]">
          {getKindLabel(format.kind)} · 只填关键结果
        </p>
        <div className="grid gap-3">
          {format.blanks?.map((blank) => (
            <label
              className="grid gap-2 text-sm font-semibold text-[var(--claude-text-100)]"
              key={blank.id}
            >
              {blank.label}
              <input
                className="rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-base outline-none focus:border-[var(--claude-accent)]"
                disabled={disabled}
                onChange={(event) =>
                  onChange({
                    ...values,
                    [blank.id]: event.target.value,
                  })
                }
                placeholder={blank.placeholder ?? '填入答案'}
                type="text"
                value={values[blank.id] ?? ''}
              />
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (format.kind === 'numeric') {
    return (
      <div className="mt-4 space-y-3">
        <p className="text-xs font-semibold text-[var(--claude-text-500)]">
          {getKindLabel(format.kind)} · 可以填小数、分数或表达式，输入字母会出现联想
        </p>
        <MathExpressionInput
          disabled={disabled}
          onChange={onChange}
          placeholder={format.placeholder}
          unit={format.unit}
          value={getTextValue(value)}
        />
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <p className="text-xs font-semibold text-[var(--claude-text-500)]">
        {getKindLabel(format.kind)} · 写一句话或关键词即可
      </p>
      <textarea
        className="min-h-[92px] w-full rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-base leading-7 outline-none focus:border-[var(--claude-accent)]"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder={format.placeholder ?? '写下你的判断、关键词或一句话思路'}
        value={getTextValue(value)}
      />
    </div>
  );
}
