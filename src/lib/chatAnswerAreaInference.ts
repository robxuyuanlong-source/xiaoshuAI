import type { AssessmentResponseFormat } from './assessmentResponseFormat';
import { inferActionChatAnswerArea } from './chatActionAnswerAreaInference.ts';
import type { ChatAnswerArea, ChatAnswerAreaItem } from './chatAnswerArea';

const MAX_INFERRED_ITEMS = 8;

const EXERCISE_CUE_PATTERN =
  /(小检查|检查题|自检题|练一练|练习题|判断题|填空题|选择题|诊断题|变式检查|实战|请.{0,8}回答|先自己|完成.{0,8}题)/;

const QUESTION_ITEM_PATTERN =
  /^\s*(?:[-*]\s*)?(?:\d{1,2}[.)、]|[（(]\d{1,2}[）)])\s*(.+)$/;

const OPTION_LINE_PATTERN =
  /^\s*(?:[-*]\s*)?[（(]?([A-Fa-f])[）).、:：]\s*(.+)$/;

const STOP_AFTER_ITEMS_PATTERN =
  /^(?:```|#{1,6}\s+|完成(?:判断|练习|作答)|如果你愿意|自我评估|评估指南|参考答案|答案|解析|达标信号|可以继续|我会帮你|我再)/;

interface RawQuestionItem {
  extraLines: string[];
  text: string;
}

function cleanLine(line: string) {
  return line.replace(/^\s*>\s?/, '').trim();
}

function stripMarkdownInline(value: string) {
  return value
    .replace(/[*_`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTitle(line: string) {
  const title = stripMarkdownInline(
    cleanLine(line)
      .replace(/^#{1,6}\s*/, '')
      .replace(/^\d{1,2}[.)、]\s*/, ''),
  )
    .replace(/[：:]\s*$/, '')
    .trim();

  return title ? title.slice(0, 60) : '答题区';
}

function getTitleLine(lines: string[], cueIndex: number) {
  const cueLine = cleanLine(lines[cueIndex]);
  if (/^#{1,6}\s+/.test(cueLine)) {
    return cueLine;
  }

  for (let index = cueIndex - 1; index >= Math.max(0, cueIndex - 6); index -= 1) {
    const line = cleanLine(lines[index]);
    if (/^#{1,6}\s+/.test(line) && EXERCISE_CUE_PATTERN.test(line)) {
      return line;
    }
  }

  return cueLine;
}

function shouldStopCollecting(line: string, hasItems: boolean) {
  if (!hasItems) {
    return line.startsWith('```');
  }

  return STOP_AFTER_ITEMS_PATTERN.test(line);
}

function parseQuestionItems(lines: string[], cueIndex: number) {
  const items: RawQuestionItem[] = [];
  let current: RawQuestionItem | null = null;

  for (let index = cueIndex + 1; index < lines.length; index += 1) {
    const line = cleanLine(lines[index]);
    if (!line) {
      continue;
    }

    if (shouldStopCollecting(line, items.length > 0)) {
      break;
    }

    const itemMatch = line.match(QUESTION_ITEM_PATTERN);
    if (itemMatch) {
      current = {
        extraLines: [],
        text: stripMarkdownInline(itemMatch[1]),
      };
      items.push(current);
      if (items.length >= MAX_INFERRED_ITEMS) {
        break;
      }
      continue;
    }

    if (current && OPTION_LINE_PATTERN.test(line)) {
      current.extraLines.push(stripMarkdownInline(line));
    }
  }

  return items.filter((item) => item.text);
}

function getCueContext(lines: string[], cueIndex: number) {
  return lines
    .slice(cueIndex, Math.min(lines.length, cueIndex + 8))
    .map(cleanLine)
    .filter(Boolean)
    .join(' ');
}

function extractOptions(item: RawQuestionItem) {
  const options = item.extraLines.flatMap((line) => {
    const match = line.match(OPTION_LINE_PATTERN);
    if (!match) {
      return [];
    }

    return [
      {
        id: match[1].toUpperCase(),
        label: match[2].trim().slice(0, 160),
      },
    ];
  });

  return options.length >= 2 ? options.slice(0, 6) : [];
}

function extractJudgmentTarget(context: string) {
  const match =
    context.match(/判断(?:下列|下面)?(?:式子|表达式|说法|命题|选项)?(?:是否|是不是|能否)?(?:为|是|属于)([^，。；;:：\n]+)/) ??
    context.match(/是否(?:为|是|属于)([^，。；;:：\n]+)/);

  return match?.[1]?.trim() ?? null;
}

function isJudgmentContext(context: string, prompt: string) {
  return /判断|是否|是不是|对不对|正确|错误|属于|满足/.test(context + prompt);
}

function makePrompt(itemText: string, context: string) {
  const target = extractJudgmentTarget(context);
  const normalized = itemText.trim();

  if (
    target &&
    !/[？?吗]|是否|是不是|正确|错误|属于|满足/.test(normalized)
  ) {
    return `${normalized} 是${target}。`;
  }

  return normalized;
}

function getResponseFormat(
  item: RawQuestionItem,
  context: string,
  prompt: string,
): AssessmentResponseFormat {
  const options = extractOptions(item);
  if (options.length >= 2) {
    return {
      kind: /多选|多个|全选/.test(context) ? 'multiple_choice' : 'single_choice',
      options,
    };
  }

  if (isJudgmentContext(context, prompt)) {
    return { kind: 'true_false' };
  }

  if (/填空|横线|空格|____|___/.test(context + prompt)) {
    return {
      blanks: [{ id: 'blank-1', label: '答案' }],
      kind: 'fill_blank',
    };
  }

  if (/求|计算|算出|结果|等于|多少|解得|值|化简/.test(context + prompt)) {
    return {
      kind: 'numeric',
      placeholder: '填入结果',
    };
  }

  return {
    kind: 'short_text',
    placeholder: '写一句话或关键词即可',
  };
}

function buildAnswerArea(
  titleLine: string,
  context: string,
  rawItems: RawQuestionItem[],
): ChatAnswerArea | null {
  const items = rawItems.flatMap((item, index): ChatAnswerAreaItem[] => {
    const prompt = makePrompt(item.text, context);
    if (!prompt) {
      return [];
    }

    return [
      {
        id: `q${index + 1}`,
        prompt: prompt.slice(0, 320),
        responseFormat: getResponseFormat(item, context, prompt),
      },
    ];
  });

  if (items.length === 0) {
    return null;
  }

  return {
    description: '不用在聊天框里整段作答，直接在这里选择或填写关键答案。',
    items,
    submitLabel: '提交我的答案',
    title: normalizeTitle(titleLine),
  };
}

export function inferChatAnswerAreaFromText(content: string): ChatAnswerArea | null {
  const lines = content.replace(/\r\n/g, '\n').split('\n');

  for (let cueIndex = lines.length - 1; cueIndex >= 0; cueIndex -= 1) {
    const line = cleanLine(lines[cueIndex]);
    if (!EXERCISE_CUE_PATTERN.test(line)) {
      continue;
    }

    const rawItems = parseQuestionItems(lines, cueIndex);
    if (rawItems.length === 0) {
      continue;
    }

    return buildAnswerArea(getTitleLine(lines, cueIndex), getCueContext(lines, cueIndex), rawItems);
  }

  return inferActionChatAnswerArea(lines);
}
