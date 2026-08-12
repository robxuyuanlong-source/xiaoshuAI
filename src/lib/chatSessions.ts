import type { ChatMessage } from './chatArtifacts';
import {
  normalizeChatMessageStructuredData,
  type ChatMessageLearningPlanContext,
} from './chatMessageMetadata';
import {
  normalizeChatTeachingMode,
  type ChatTeachingMode,
} from './chatTeachingMode';
import { createId } from './createId';

export interface ChatSession {
  id: string;
  createdAt: number;
  customTitle: string | null;
  isPinned: boolean;
  teachingMode: ChatTeachingMode;
  updatedAt: number;
  selectedArtifactId: string | null;
  messages: ChatMessage[];
}

export interface ChatSessionListItem {
  id: string;
  isPinned: boolean;
  preview: string;
  routingText?: string;
  title: string;
  updatedAt: number;
}

export function formatLearningPlanRoutingContext(context: ChatMessageLearningPlanContext) {
  return [
    `learning-plan-id:${context.planId}`,
    `learning-stage-id:${context.stageId}`,
    `learning-plan-title:${context.planTitle}`,
    `learning-stage-title:${context.stageTitle}`,
    `learning-stage-index:${context.stageIndex + 1}`,
  ].join(' ');
}

function stripCodeBlocks(content: string) {
  return content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength).trim()}…`;
}

function normalizeLegacyKickoffContent(content: string) {
  const normalized = content.replace(/\s+/g, ' ').trim();
  const isLegacyKickoff =
    (normalized.startsWith('我现在正式开始学习这个计划中的当前阶段：') ||
      normalized.startsWith('我现在继续学习这个计划中的当前阶段：')) &&
    normalized.includes('请你不要等我继续追问，直接带我进入这一阶段的引导式学习。');

  if (!isLegacyKickoff) {
    return content;
  }

  const stageMatch = normalized.match(/第\s*(\d+)\s*阶段《([^》]+)》/);
  if (normalized.startsWith('我现在继续学习这个计划中的当前阶段：')) {
    return stageMatch
      ? `继续第 ${stageMatch[1]} 阶段导学：${stageMatch[2]}`
      : '继续当前阶段导学';
  }

  return stageMatch
    ? `开始第 ${stageMatch[1]} 阶段导学：${stageMatch[2]}`
    : '开始当前阶段导学';
}

function isKickoffSummary(content: string) {
  const normalized = stripCodeBlocks(content);

  return (
    /^开始第\s*\d+\s*阶段导学[:：]/.test(normalized) ||
    /^继续第\s*\d+\s*阶段导学[:：]/.test(normalized) ||
    normalized === '开始当前阶段导学' ||
    normalized === '继续当前阶段导学'
  );
}

function normalizeStoredMessage(value: unknown): ChatMessage | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatMessage>;
  const role = candidate.role;

  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.content !== 'string' ||
    (role !== 'user' && role !== 'assistant')
  ) {
    return null;
  }

  return {
    id: candidate.id,
    role,
    content: normalizeLegacyKickoffContent(candidate.content),
    structuredData: normalizeChatMessageStructuredData(candidate.structuredData),
  };
}

export function normalizeChatSession(value: unknown): ChatSession | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatSession>;
  if (typeof candidate.id !== 'string' || !Array.isArray(candidate.messages)) {
    return null;
  }

  const messages = candidate.messages
    .map((message) => normalizeStoredMessage(message))
    .filter((message): message is ChatMessage => message !== null);

  if (messages.length === 0) {
    return null;
  }

  const createdAt =
    typeof candidate.createdAt === 'number' ? candidate.createdAt : Date.now();
  const updatedAt =
    typeof candidate.updatedAt === 'number' ? candidate.updatedAt : createdAt;

  return {
    id: candidate.id,
    createdAt,
    customTitle:
      typeof candidate.customTitle === 'string' && candidate.customTitle.trim()
        ? candidate.customTitle.trim()
        : null,
    isPinned: candidate.isPinned === true,
    teachingMode: normalizeChatTeachingMode(candidate.teachingMode),
    updatedAt,
    selectedArtifactId:
      typeof candidate.selectedArtifactId === 'string'
        ? candidate.selectedArtifactId
        : null,
    messages,
  };
}

export function createChatSession(initialMessages: ChatMessage[]): ChatSession {
  const now = Date.now();

  return {
    id: createId(),
    createdAt: now,
    customTitle: null,
    isPinned: false,
    teachingMode: 'auto',
    updatedAt: now,
    selectedArtifactId: null,
    messages: initialMessages,
  };
}

export function normalizeStoredSessions(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((session) => normalizeChatSession(session))
    .filter((session): session is ChatSession => session !== null);
}

export function getSessionTitleFromMessages(messages: ChatMessage[]) {
  const firstUserMessage = messages.find(
    (message) =>
      message.role === 'user' &&
      stripCodeBlocks(message.content) &&
      !isKickoffSummary(message.content),
  );

  if (!firstUserMessage) {
    const kickoffMessage = messages.find(
      (message) => message.role === 'user' && stripCodeBlocks(message.content),
    );

    if (!kickoffMessage) {
      return '新对话';
    }

    return truncate(stripCodeBlocks(kickoffMessage.content), 24);
  }

  return truncate(stripCodeBlocks(firstUserMessage.content), 24);
}

export function getSessionDisplayTitle(session: Pick<ChatSession, 'customTitle' | 'messages'>) {
  if (session.customTitle?.trim()) {
    return session.customTitle.trim();
  }

  return getSessionTitleFromMessages(session.messages);
}

export function getSessionPreview(messages: ChatMessage[]) {
  const latestMessage = [...messages]
    .reverse()
    .find((message) => stripCodeBlocks(message.content) && !isKickoffSummary(message.content));

  if (!latestMessage) {
    const kickoffMessage = [...messages]
      .reverse()
      .find((message) => stripCodeBlocks(message.content));

    if (!kickoffMessage) {
      return '点击继续这个对话';
    }

    return truncate(stripCodeBlocks(kickoffMessage.content), 52);
  }

  return truncate(stripCodeBlocks(latestMessage.content), 52);
}

export function getSessionRoutingText(
  messages: Pick<ChatMessage, 'content' | 'role' | 'structuredData'>[],
) {
  const contentText = messages
    .filter((message) => message.role === 'user')
    .map((message) => stripCodeBlocks(message.content))
    .filter(Boolean)
    .join(' ');
  const contextText = messages
    .map((message) => message.structuredData?.learningPlanContext)
    .filter((context): context is ChatMessageLearningPlanContext => !!context)
    .map(formatLearningPlanRoutingContext)
    .join(' ');
  const text = [contentText, contextText].filter(Boolean).join(' ');

  return truncate(text, 800);
}

export function toChatSessionListItem(
  session: Pick<ChatSession, 'customTitle' | 'id' | 'isPinned' | 'messages' | 'updatedAt'>,
): ChatSessionListItem {
  return {
    id: session.id,
    isPinned: session.isPinned,
    preview: getSessionPreview(session.messages),
    routingText: getSessionRoutingText(session.messages),
    title: getSessionDisplayTitle(session),
    updatedAt: session.updatedAt,
  };
}

export function normalizeChatSessionListItem(value: unknown): ChatSessionListItem | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatSessionListItem>;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.title !== 'string' ||
    typeof candidate.preview !== 'string' ||
    typeof candidate.updatedAt !== 'number'
  ) {
    return null;
  }

  return {
    id: candidate.id,
    isPinned: candidate.isPinned === true,
    preview: candidate.preview.trim() || '点击继续这个对话',
    routingText:
      typeof candidate.routingText === 'string' && candidate.routingText.trim()
        ? candidate.routingText.trim()
        : undefined,
    title: candidate.title.trim() || '新对话',
    updatedAt: candidate.updatedAt,
  };
}

export function normalizeChatSessionListItems(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeChatSessionListItem(item))
    .filter((item): item is ChatSessionListItem => item !== null);
}

export function sortChatSessionListItems(items: ChatSessionListItem[]) {
  return [...items].sort((left, right) => {
    if (left.isPinned !== right.isPinned) {
      return left.isPinned ? -1 : 1;
    }

    return right.updatedAt - left.updatedAt;
  });
}

export function mergeChatSessionListItems(
  baseItems: ChatSessionListItem[],
  overrideItems: ChatSessionListItem[],
) {
  const merged = new Map<string, ChatSessionListItem>();

  for (const item of baseItems) {
    merged.set(item.id, item);
  }

  for (const item of overrideItems) {
    merged.set(item.id, item);
  }

  return sortChatSessionListItems([...merged.values()]);
}

export function sortSessions(sessions: ChatSession[]) {
  return [...sessions].sort((left, right) => {
    if (left.isPinned !== right.isPinned) {
      return left.isPinned ? -1 : 1;
    }

    return right.updatedAt - left.updatedAt;
  });
}
