import type { AssessmentResponseFormat } from './assessmentResponseFormat';
import type { ChatAnswerArea } from './chatAnswerArea';

const ACTION_CUE_PATTERN =
  /(下一步建议|下一步|接下来|变形实操|你来|轮到你|试着|重新试试|再试|要不要|告诉我|请.{0,16}(?:告诉|写出|算出|求出|填出|完成|选择|判断))/;

const STOP_AFTER_ACTION_PATTERN =
  /^(?:```|#{1,6}\s+(?!.*(?:下一步建议|变形实操|练习|实操))|可以继续追问|如果你愿意)/;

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

  return title ? title.slice(0, 60) : '下一步练习';
}

function getActionTitleLine(lines: string[], cueIndex: number) {
  const cueLine = cleanLine(lines[cueIndex]);
  for (let index = cueIndex + 1; index < Math.min(lines.length, cueIndex + 6); index += 1) {
    const line = cleanLine(lines[index]);
    if (/^#{1,6}\s+/.test(line) && /(自检题|检查题|练一练|练习题|判断题|填空题|选择题)/.test(line)) {
      return line;
    }
  }

  if (/^#{1,6}\s+/.test(cueLine)) {
    return cueLine;
  }

  for (let index = cueIndex - 1; index >= Math.max(0, cueIndex - 5); index -= 1) {
    const line = cleanLine(lines[index]);
    if (/^#{1,6}\s+/.test(line) && ACTION_CUE_PATTERN.test(line)) {
      return line;
    }
  }

  return '下一步练习';
}

function isSkippableActionLine(line: string) {
  return (
    line === '---' ||
    /^#{1,6}\s+/.test(line) ||
    /^\*\*?题目[：:]?\*\*?$/.test(line) ||
    /^题目[：:]?$/.test(line)
  );
}

function looksLikeActionSupportLine(line: string) {
  return /^[(（>]/.test(line) || /不必写解释|只回答|我等你回答后/.test(line);
}

function getActionPrompt(lines: string[], cueIndex: number) {
  const promptLines: string[] = [];
  const detailLines: string[] = [];
  const cueLine = stripMarkdownInline(cleanLine(lines[cueIndex]));

  for (let index = cueIndex; index < Math.min(lines.length, cueIndex + 12); index += 1) {
    const line = cleanLine(lines[index]);
    if (!line) {
      continue;
    }

    if (index === cueIndex) {
      promptLines.push(cueLine);
      continue;
    }

    if (isSkippableActionLine(line)) {
      continue;
    }

    if (STOP_AFTER_ACTION_PATTERN.test(line)) {
      break;
    }

    if (looksLikeActionSupportLine(line)) {
      if (detailLines.length > 0) {
        break;
      }
      continue;
    }

    detailLines.push(stripMarkdownInline(line));
  }

  if (detailLines.length > 0) {
    const prompt = detailLines.join(' ').replace(/\s+/g, ' ').trim();
    if (/对还是错|正确还是错误|是否正确|是不是/.test(cueLine) && !/对还是错|正确还是错误|是否正确|是不是/.test(prompt)) {
      return `${prompt} 这个说法对还是错？`;
    }

    return prompt;
  }

  return promptLines.join(' ').replace(/\s+/g, ' ').trim();
}

function getActionResponseFormat(prompt: string): AssessmentResponseFormat {
  if (
    /\$?a\$?\s*(?:和|与|、)\s*\$?b\$?/i.test(prompt) &&
    /分别|多少|值/.test(prompt)
  ) {
    return {
      blanks: [
        { id: 'a', label: 'a' },
        { id: 'b', label: 'b' },
      ],
      kind: 'fill_blank',
    };
  }

  if (/判断|是否|是不是|对不对|正确|错误/.test(prompt)) {
    return { kind: 'true_false' };
  }

  if (/填空|横线|空格|____|___/.test(prompt)) {
    return {
      blanks: [{ id: 'blank-1', label: '答案' }],
      kind: 'fill_blank',
    };
  }

  if (/求|计算|算出|结果|等于|多少|解得|值|化简/.test(prompt)) {
    return {
      kind: 'numeric',
      placeholder: '填入结果',
    };
  }

  return {
    kind: 'short_text',
    placeholder: '写出你的关键步骤或结论即可',
  };
}

function shouldUseContinueOnlyAction(title: string, prompt: string) {
  const combined = `${title} ${prompt}`;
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

function buildRetryCalculationItems(prompt: string) {
  if (
    !/(重新试试|再试|试试|用这个方法)/.test(prompt) ||
    !/(判断过程和结果|过程和结果|判断.*结果)/.test(prompt)
  ) {
    return null;
  }

  return [
    {
      id: 'can-reduce',
      prompt: '整数和分母有没有可以先约掉的公因数？',
      responseFormat: {
        kind: 'single_choice' as const,
        options: [
          { id: 'A', label: '有，可以先约分' },
          { id: 'B', label: '没有，直接乘' },
        ],
      },
    },
    {
      id: 'result',
      prompt: '最后结果是多少？',
      responseFormat: {
        kind: 'numeric' as const,
        placeholder: '填入最简结果',
      },
    },
  ];
}

function asksForActionableAnswer(prompt: string) {
  const asksWithQuestionMark =
    /[？?]/.test(prompt) &&
    /多少|是什么|是否|是不是|哪(?:个|些)|判断|选择|求|算|填|写|结果|等于|对不对|正确|错误/.test(
      prompt,
    );
  const directRequest =
    /请.{0,24}(?:告诉|回答|写出|算出|求出|填出|选择|判断|完成|提交)/.test(
      prompt,
    ) || /告诉我.{0,40}(?:判断|过程|结果|答案|结论|怎么做)/.test(prompt);
  const learnerTurn =
    /(?:你来|轮到你|先自己).{0,40}(?:做|算|试|判断|选择|填|写|回答|完成)/.test(
      prompt,
    );
  const tryWithDeliverable =
    /试着.{0,120}(?:告诉|回答|写出|算出|求出|填出|选择|判断|整理后|结果是|等于多少|是多少|是什么|[？?])/.test(
      prompt,
    );

  return asksWithQuestionMark || directRequest || learnerTurn || tryWithDeliverable;
}

function buildActionAnswerArea(lines: string[], cueIndex: number): ChatAnswerArea | null {
  const prompt = getActionPrompt(lines, cueIndex);
  if (!prompt || prompt.length < 8) {
    return null;
  }

  const title = normalizeTitle(getActionTitleLine(lines, cueIndex));
  if (shouldUseContinueOnlyAction(title, prompt)) {
    return {
      description: '这一步不需要填写答案，点击按钮让晓数带你进入下一步。',
      items: [
        {
          id: 'continue',
          prompt: '我已经完成本阶段回顾，准备进入下一步。',
          responseFormat: { kind: 'continue' },
        },
      ],
      submitLabel: '进入下一步',
      title,
    };
  }

  if (!asksForActionableAnswer(prompt)) {
    return null;
  }

  const retryCalculationItems = buildRetryCalculationItems(prompt);
  if (retryCalculationItems) {
    return {
      description: '先点选能否约分，再填最后结果即可，不用打一大段过程。',
      items: retryCalculationItems,
      submitLabel: '提交这一步',
      title,
    };
  }

  return {
    description: '这一步也可以直接在答题区完成，不用回到底部聊天框。',
    items: [
      {
        id: 'q1',
        prompt: prompt.slice(0, 320),
        responseFormat: getActionResponseFormat(prompt),
      },
    ],
    submitLabel: '提交这一步',
    title,
  };
}

export function inferActionChatAnswerArea(lines: string[]) {
  for (let cueIndex = lines.length - 1; cueIndex >= 0; cueIndex -= 1) {
    const line = cleanLine(lines[cueIndex]);
    if (!ACTION_CUE_PATTERN.test(line)) {
      continue;
    }

    const answerArea = buildActionAnswerArea(lines, cueIndex);
    if (answerArea) {
      return answerArea;
    }
  }

  return null;
}
