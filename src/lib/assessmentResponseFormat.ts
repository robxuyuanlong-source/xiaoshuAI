export type AssessmentResponseKind =
  | 'continue'
  | 'fill_blank'
  | 'multiple_choice'
  | 'numeric'
  | 'short_text'
  | 'single_choice'
  | 'true_false';

export type StructuredAnswerValue = Record<string, string> | string | string[];

export interface AssessmentResponseOption {
  id: string;
  label: string;
}

export interface AssessmentResponseBlank {
  id: string;
  label: string;
  placeholder?: string;
}

export interface AssessmentResponseFormat {
  blanks?: AssessmentResponseBlank[];
  kind: AssessmentResponseKind;
  options?: AssessmentResponseOption[];
  placeholder?: string;
  tolerance?: number;
  unit?: string;
}

const MAX_LABEL_LENGTH = 160;
const MAX_ID_LENGTH = 50;
const SERIALIZED_ANSWER_PREFIX = '[structured-answer]';

function normalizeText(value: unknown, maxLength = MAX_LABEL_LENGTH) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized ? normalized.slice(0, maxLength) : null;
}

function normalizeId(value: unknown, fallback: string) {
  const text = normalizeText(value, MAX_ID_LENGTH);
  if (!text) {
    return fallback;
  }

  return text.replace(/\s+/g, '-').slice(0, MAX_ID_LENGTH);
}

function normalizeOptions(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item, index): AssessmentResponseOption[] => {
    if (!item || typeof item !== 'object') {
      return [];
    }

    const candidate = item as Partial<AssessmentResponseOption>;
    const label = normalizeText(candidate.label);
    if (!label) {
      return [];
    }

    return [
      {
        id: normalizeId(candidate.id, `option-${index + 1}`),
        label,
      },
    ];
  });
}

function normalizeBlanks(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item, index): AssessmentResponseBlank[] => {
    if (!item || typeof item !== 'object') {
      return [];
    }

    const candidate = item as Partial<AssessmentResponseBlank>;
    const label = normalizeText(candidate.label, 80);
    if (!label) {
      return [];
    }

    return [
      {
        id: normalizeId(candidate.id, `blank-${index + 1}`),
        label,
        placeholder: normalizeText(candidate.placeholder, 80) ?? undefined,
      },
    ];
  });
}

export function normalizeAssessmentResponseFormat(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<AssessmentResponseFormat>;
  const kind = candidate.kind;
  if (
    kind !== 'fill_blank' &&
    kind !== 'continue' &&
    kind !== 'multiple_choice' &&
    kind !== 'numeric' &&
    kind !== 'short_text' &&
    kind !== 'single_choice' &&
    kind !== 'true_false'
  ) {
    return null;
  }

  if (kind === 'single_choice' || kind === 'multiple_choice') {
    const options = normalizeOptions(candidate.options).slice(0, 6);
    if (options.length < 2) {
      return null;
    }

    return { kind, options };
  }

  if (kind === 'fill_blank') {
    const blanks = normalizeBlanks(candidate.blanks).slice(0, 5);
    return {
      blanks: blanks.length > 0 ? blanks : [{ id: 'blank-1', label: '答案' }],
      kind,
    };
  }

  if (kind === 'numeric') {
    return {
      kind,
      placeholder: normalizeText(candidate.placeholder, 80) ?? undefined,
      tolerance:
        typeof candidate.tolerance === 'number' && Number.isFinite(candidate.tolerance)
          ? Math.max(0, candidate.tolerance)
          : undefined,
      unit: normalizeText(candidate.unit, 30) ?? undefined,
    };
  }

  if (kind === 'continue') {
    return { kind };
  }

  return {
    kind,
    placeholder: normalizeText(candidate.placeholder, 120) ?? undefined,
  };
}

export function getQuestionResponseFormat(
  format: AssessmentResponseFormat | null | undefined,
): AssessmentResponseFormat {
  return format ?? { kind: 'short_text', placeholder: '写一句话或关键词即可' };
}

export function createEmptyStructuredAnswer(format: AssessmentResponseFormat) {
  if (format.kind === 'continue') {
    return 'confirmed';
  }

  if (format.kind === 'multiple_choice') {
    return [] as string[];
  }

  if (format.kind === 'fill_blank') {
    return Object.fromEntries((format.blanks ?? []).map((blank) => [blank.id, '']));
  }

  return '';
}

function parseSerializedAnswer(value: string) {
  if (!value.startsWith(SERIALIZED_ANSWER_PREFIX)) {
    return null;
  }

  try {
    return JSON.parse(value.slice(SERIALIZED_ANSWER_PREFIX.length)) as {
      value?: StructuredAnswerValue;
    };
  } catch {
    return null;
  }
}

export function restoreStructuredAnswer(
  format: AssessmentResponseFormat,
  storedAnswer: string | null | undefined,
) {
  if (!storedAnswer) {
    return createEmptyStructuredAnswer(format);
  }

  const parsed = parseSerializedAnswer(storedAnswer);
  if (parsed?.value !== undefined) {
    return parsed.value;
  }

  if (format.kind === 'short_text') {
    return storedAnswer;
  }

  return createEmptyStructuredAnswer(format);
}

function getOptionText(format: AssessmentResponseFormat, optionId: string) {
  const option = format.options?.find((item) => item.id === optionId);
  return option ? `${option.id}. ${option.label}` : optionId;
}

export function describeStructuredAnswer(
  format: AssessmentResponseFormat,
  value: StructuredAnswerValue,
) {
  if (format.kind === 'single_choice') {
    return typeof value === 'string' && value
      ? `选择：${getOptionText(format, value)}`
      : '';
  }

  if (format.kind === 'multiple_choice') {
    const values = Array.isArray(value) ? value : [];
    return values.length > 0
      ? `选择：${values.map((item) => getOptionText(format, item)).join('；')}`
      : '';
  }

  if (format.kind === 'true_false') {
    return value === 'true' ? '判断：正确' : value === 'false' ? '判断：错误' : '';
  }

  if (format.kind === 'fill_blank') {
    const values = value && !Array.isArray(value) && typeof value === 'object' ? value : {};
    return (format.blanks ?? [])
      .map((blank) => `${blank.label}=${values[blank.id] ?? ''}`)
      .join('；');
  }

  if (format.kind === 'numeric') {
    const answer = typeof value === 'string' ? value.trim() : '';
    return answer ? `数值：${answer}${format.unit ? ` ${format.unit}` : ''}` : '';
  }

  if (format.kind === 'continue') {
    return '继续下一步';
  }

  return typeof value === 'string' ? value.trim() : '';
}

export function serializeStructuredAnswer(
  format: AssessmentResponseFormat,
  value: StructuredAnswerValue,
) {
  const text = describeStructuredAnswer(format, value);
  if (!text) {
    return '';
  }

  return `${SERIALIZED_ANSWER_PREFIX}${JSON.stringify({
    kind: format.kind,
    text,
    value,
  })}`;
}

export function isStructuredAnswerComplete(
  format: AssessmentResponseFormat,
  value: StructuredAnswerValue,
) {
  if (format.kind === 'continue') {
    return true;
  }

  if (format.kind === 'multiple_choice') {
    return Array.isArray(value) && value.length > 0;
  }

  if (format.kind === 'fill_blank') {
    const values = value && !Array.isArray(value) && typeof value === 'object' ? value : {};
    return (format.blanks ?? []).every((blank) => values[blank.id]?.trim());
  }

  return typeof value === 'string' && value.trim().length > 0;
}
