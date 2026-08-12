import {
  describeStructuredAnswer,
  normalizeAssessmentResponseFormat,
  type AssessmentResponseFormat,
  type StructuredAnswerValue,
} from './assessmentResponseFormat.ts';

export const ANSWER_AREA_LANGUAGE = 'answer-area';

export interface ChatAnswerAreaItem {
  id: string;
  prompt: string;
  responseFormat: AssessmentResponseFormat | null;
}

export interface ChatAnswerArea {
  description: string | null;
  items: ChatAnswerAreaItem[];
  submitLabel: string;
  title: string;
}

export interface ChatAnswerAreaSubmission {
  displayContent: string;
  requestContent: string;
}

const MAX_ITEMS = 8;
const INTERNAL_SUBMISSION_INSTRUCTION_PATTERN =
  /^最后必须给出「下一步行动」，明确告诉我现在该做什么；如果需要我继续答题、重做或确认进入下一步，请输出 answer-area 代码块，不要只放在 follow-up-questions 里。$/;
const ANSWER_AREA_SUBMISSION_HEADER_PATTERN =
  /^我完成了答题区「[^」]+」(?:，请帮我批改。|。)$/;
const ANSWER_AREA_GRADING_REQUEST_PATTERN =
  /^请先逐题判断对错，再指出我最需要补的一处，不要直接展开太长。$/;
const ANSWER_AREA_NEXT_STEP_REQUEST_PATTERN =
  /^批改后请直接告诉我下一步该做什么。$/;

function normalizeText(value: unknown, fallback: string, maxLength = 180) {
  if (typeof value !== 'string') {
    return fallback;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized ? normalized.slice(0, maxLength) : fallback;
}

function normalizeOptionalText(value: unknown, maxLength = 220) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized ? normalized.slice(0, maxLength) : null;
}

function normalizeId(value: unknown, fallback: string) {
  return normalizeText(value, fallback, 50).replace(/\s+/g, '-');
}

function shouldUseContinueOnlyAnswerArea(
  title: string,
  description: string | null,
  items: ChatAnswerAreaItem[],
) {
  if (items.length !== 1) {
    return false;
  }

  const combined = [title, description ?? '', items[0].prompt].join(' ');
  const looksLikeStageSummary =
    /阶段.{0,10}(?:回顾|总结|完成|下一步)|恭喜|成功攻克|所有核心目标|进入下一(?:步|阶段)/.test(
      combined,
    );
  const asksForStudentAnswer =
    /试着|你来|轮到你|先自己|练一练|小检查|自检题|检查题|请.{0,16}(?:告诉|回答|写出|算出|求出|填出|选择|判断|完成)/.test(
      combined,
    );

  return looksLikeStageSummary && !asksForStudentAnswer;
}

export function normalizeChatAnswerArea(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as {
    description?: unknown;
    items?: unknown;
    questions?: unknown;
    submitLabel?: unknown;
    title?: unknown;
  };
  const rawItems = Array.isArray(candidate.items)
    ? candidate.items
    : Array.isArray(candidate.questions)
      ? candidate.questions
      : [];
  const items = rawItems.flatMap((item, index): ChatAnswerAreaItem[] => {
    if (!item || typeof item !== 'object') {
      return [];
    }

    const rawItem = item as {
      id?: unknown;
      prompt?: unknown;
      responseFormat?: unknown;
    };
    const prompt = normalizeOptionalText(rawItem.prompt, 320);
    if (!prompt) {
      return [];
    }

    return [
      {
        id: normalizeId(rawItem.id, `q${index + 1}`),
        prompt,
        responseFormat: normalizeAssessmentResponseFormat(rawItem.responseFormat),
      },
    ];
  }).slice(0, MAX_ITEMS);

  if (items.length === 0) {
    return null;
  }

  const title = normalizeText(candidate.title, '答题区', 80);
  const description = normalizeOptionalText(candidate.description);

  if (shouldUseContinueOnlyAnswerArea(title, description, items)) {
    return {
      description: '这一步不需要填写答案，点击按钮让晓数带你进入下一步。',
      items: items.map((item) => ({
        ...item,
        prompt: '我已经完成本阶段回顾，准备进入下一步。',
        responseFormat: { kind: 'continue' as const },
      })),
      submitLabel: '进入下一步',
      title,
    };
  }

  return {
    description,
    items,
    submitLabel: normalizeText(candidate.submitLabel, '提交我的答案', 40),
    title,
  };
}

export function parseChatAnswerAreaJson(code: string) {
  try {
    return normalizeChatAnswerArea(JSON.parse(code));
  } catch {
    return null;
  }
}

export function formatChatAnswerAreaSubmission(
  answerArea: ChatAnswerArea,
  answers: Record<string, StructuredAnswerValue>,
): ChatAnswerAreaSubmission {
  const isContinueOnly = answerArea.items.every(
    (item) => item.responseFormat?.kind === 'continue',
  );

  if (isContinueOnly) {
    const displayContent = [
      `我完成了「${answerArea.title}」。`,
      answerArea.items[0]?.prompt ?? '我已经准备好进入下一步。',
    ].join('\n');
    const requestContent = [
      `我完成了「${answerArea.title}」。`,
      answerArea.items[0]?.prompt ?? '我已经准备好进入下一步。',
      '请直接带我进入下一步。',
    ].join('\n');

    return { displayContent, requestContent };
  }

  const answerLines = answerArea.items.map((item, index) => {
    const value = answers[item.id] ?? '';
    const answerText = describeStructuredAnswer(
      item.responseFormat ?? { kind: 'short_text' },
      value,
    );

    return [
      `${index + 1}. ${item.prompt}`,
      `我的答案：${answerText || '未作答'}`,
    ].join('\n');
  });

  const displayContent = answerLines.join('\n\n');
  const requestContent = [
    `我完成了答题区「${answerArea.title}」，请帮我批改。`,
    '请先逐题判断对错，再指出我最需要补的一处，不要直接展开太长。',
    '批改后请直接告诉我下一步该做什么。',
    '',
    answerLines.join('\n\n'),
  ].join('\n');

  return { displayContent, requestContent };
}

export function stripInternalAnswerAreaSubmissionInstructions(content: string) {
  return content
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim();
      return (
        !ANSWER_AREA_SUBMISSION_HEADER_PATTERN.test(trimmed) &&
        !ANSWER_AREA_GRADING_REQUEST_PATTERN.test(trimmed) &&
        !ANSWER_AREA_NEXT_STEP_REQUEST_PATTERN.test(trimmed) &&
        !INTERNAL_SUBMISSION_INSTRUCTION_PATTERN.test(trimmed)
      );
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
