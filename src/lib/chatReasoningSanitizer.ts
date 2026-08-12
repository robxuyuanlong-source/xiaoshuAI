const THINK_BLOCK_PATTERN = /<think\b[^>]*>[\s\S]*?(?:<\/think>|$)/gi;

const INTERNAL_MARKERS = [
  'Wait, the prompt says',
  "The user's input",
  "The user's memory",
  'So I should',
  'So I will',
  "Let's write",
  "Let's go",
  'One detail:',
  '开始生成。',
  '输出结构：',
];

const FINAL_START_PATTERNS = [
  /\n(批改结果[：:][\s\S]*)/,
  /\n(#{1,3}\s*批改结果[\s\S]*)/,
  /\n(✅[\s\S]*)/,
  /\n(你的答案(?:完全)?正确[\s\S]*)/,
  /\n(很好[，,！!][\s\S]*)/,
  /\n(下面我们[\s\S]*)/,
];

function getLastInternalMarkerIndex(content: string) {
  return Math.max(...INTERNAL_MARKERS.map((marker) => content.lastIndexOf(marker)));
}

function stripThinkBlocks(content: string) {
  return content.replace(THINK_BLOCK_PATTERN, '').trim();
}

function trimToFinalAnswer(content: string) {
  const markerIndex = getLastInternalMarkerIndex(content);
  if (markerIndex === -1) {
    return content;
  }

  const tail = content.slice(markerIndex);

  for (const pattern of FINAL_START_PATTERNS) {
    const match = tail.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return content;
}

function removeOutputPlanBlocks(lines: string[]) {
  const result: string[] = [];
  let inPlanBlock = false;

  for (const line of lines) {
    if (/^\s*输出结构[：:]\s*$/.test(line)) {
      inPlanBlock = true;
      continue;
    }

    if (inPlanBlock) {
      if (/^\s*开始生成[。.]?\s*$/.test(line)) {
        inPlanBlock = false;
      }
      continue;
    }

    result.push(line);
  }

  return result;
}

function isInternalLine(line: string) {
  const normalized = line.trim();
  if (!normalized) {
    return false;
  }

  return (
    /^开始生成[。.]?$/.test(normalized) ||
    /^Wait,\s/i.test(normalized) ||
    /^The user's\b/i.test(normalized) ||
    /^So I\b/i.test(normalized) ||
    /^Okay\.?$/i.test(normalized) ||
    /^Let's\b/i.test(normalized) ||
    /^One detail:?$/i.test(normalized) ||
    /^I (?:will|should|need to)\b/i.test(normalized) ||
    /^"?(?:解析|下一步|follow-up-questions|最需要补的一处)[：:]?\s*(?:\.\.\.)?"?$/.test(
      normalized,
    ) ||
    /^"?你的答案(?:完全)?正确[！!]?"?$/.test(normalized)
  );
}

function removeInternalLines(content: string) {
  return removeOutputPlanBlocks(content.split(/\r?\n/))
    .filter((line) => !isInternalLine(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function sanitizeAssistantResponseText(content: string) {
  const withoutThink = stripThinkBlocks(content);
  const finalOnly = trimToFinalAnswer(withoutThink);
  return removeInternalLines(finalOnly);
}

function hideIncompleteThinkTagSuffix(content: string) {
  const partialThinkTagStart = content.match(/<think\b[^>]*$/i)?.index;
  if (partialThinkTagStart !== undefined) {
    return content.slice(0, partialThinkTagStart);
  }

  const partialOpenTag = '<think';
  const lowerContent = content.toLowerCase();

  for (let length = partialOpenTag.length - 1; length > 0; length -= 1) {
    if (lowerContent.endsWith(partialOpenTag.slice(0, length))) {
      return content.slice(0, -length);
    }
  }

  return content;
}

function sanitizeAssistantResponseTextForStreaming(content: string) {
  return sanitizeAssistantResponseText(hideIncompleteThinkTagSuffix(content));
}

export function createAssistantStreamingSanitizer() {
  let rawContent = '';
  let streamedContent = '';
  let hasPendingReplacement = false;

  return {
    append(delta: string) {
      rawContent += delta;

      if (hasPendingReplacement) {
        return '';
      }

      const sanitizedContent = sanitizeAssistantResponseTextForStreaming(rawContent);
      if (!sanitizedContent.startsWith(streamedContent)) {
        hasPendingReplacement = true;
        return '';
      }

      const safeDelta = sanitizedContent.slice(streamedContent.length);
      streamedContent = sanitizedContent;
      return safeDelta;
    },
    finish() {
      const sanitizedContent = sanitizeAssistantResponseText(rawContent);
      const replacement =
        sanitizedContent === streamedContent ? null : sanitizedContent;
      streamedContent = sanitizedContent;

      return {
        content: sanitizedContent,
        rawContent,
        replacement,
      };
    },
  };
}
