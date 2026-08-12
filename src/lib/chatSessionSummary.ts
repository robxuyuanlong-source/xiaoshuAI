import type { ChatRole } from './chatArtifacts';

export interface ChatSessionSummary {
  activeArtifacts: string[];
  currentTopic: string | null;
  explainedConcepts: string[];
  summary: string;
  unresolvedPoints: string[];
  updatedAt: number;
  version: 1;
}

const MAX_ITEM_LENGTH = 60;
const MAX_SUMMARY_LENGTH = 420;
const MAX_LIST_ITEMS = 6;
const MAX_RECENT_MESSAGES = 8;
const MIN_MESSAGES_FOR_COMPRESSION = 10;
const MIN_TOTAL_CHARACTERS_FOR_COMPRESSION = 2400;
const MIN_MESSAGES_FOR_REFRESH = 8;

function normalizeString(value: unknown, maxLength = MAX_ITEM_LENGTH) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, maxLength);
}

function normalizeStringList(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  const uniqueValues = new Set<string>();
  for (const item of value) {
    const normalized = normalizeString(item);
    if (!normalized) {
      continue;
    }

    uniqueValues.add(normalized);
    if (uniqueValues.size >= MAX_LIST_ITEMS) {
      break;
    }
  }

  return [...uniqueValues];
}

export function normalizeChatSessionSummary(value: unknown): ChatSessionSummary {
  const candidate =
    value && typeof value === 'object' ? (value as Partial<ChatSessionSummary>) : {};

  return {
    activeArtifacts: normalizeStringList(candidate.activeArtifacts),
    currentTopic: normalizeString(candidate.currentTopic) ?? null,
    explainedConcepts: normalizeStringList(candidate.explainedConcepts),
    summary:
      normalizeString(candidate.summary, MAX_SUMMARY_LENGTH) ??
      '当前会话还没有稳定摘要。',
    unresolvedPoints: normalizeStringList(candidate.unresolvedPoints),
    updatedAt: typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now(),
    version: 1,
  };
}

export function formatChatSessionSummaryForPrompt(summary: ChatSessionSummary | null) {
  if (!summary) {
    return null;
  }

  return [
    '当前会话的历史摘要如下，请在需要压缩长会话上下文时参考：',
    `- 当前主题：${summary.currentTopic || '未稳定收敛'}`,
    `- 已解释知识点：${summary.explainedConcepts.join('；') || '暂无'}`,
    `- 尚未解决点：${summary.unresolvedPoints.join('；') || '暂无'}`,
    `- 当前活跃图示/画布：${summary.activeArtifacts.join('；') || '暂无'}`,
    `- 摘要：${summary.summary}`,
    '如果近期消息与摘要冲突，以近期消息为准。',
  ].join('\n');
}

export function getCompressedChatMessages<T extends { content: string; role: ChatRole }>(
  messages: T[],
  summary: ChatSessionSummary | null,
) {
  const totalCharacters = messages.reduce((sum, message) => sum + message.content.length, 0);
  const shouldCompress =
    !!summary &&
    messages.length >= MIN_MESSAGES_FOR_COMPRESSION &&
    totalCharacters >= MIN_TOTAL_CHARACTERS_FOR_COMPRESSION;

  return {
    recentMessages: shouldCompress ? messages.slice(-MAX_RECENT_MESSAGES) : messages,
    summaryContext: shouldCompress ? formatChatSessionSummaryForPrompt(summary) : null,
  };
}

export function shouldRefreshChatSessionSummary(messages: Array<{ content: string; role: ChatRole }>) {
  return messages.length >= MIN_MESSAGES_FOR_REFRESH;
}

export function getRecentMessagesForSessionSummary<T extends { content: string; role: ChatRole }>(
  messages: T[],
  maxMessages = 12,
) {
  return messages
    .map((message) => ({
      content: message.content.replace(/\s+/g, ' ').trim(),
      role: message.role,
    }))
    .filter((message) => message.content)
    .slice(-maxMessages);
}
