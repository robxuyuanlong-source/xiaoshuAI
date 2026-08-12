import type { ChatRole } from './chatArtifacts.ts';
import { getRecentMessagesForSessionSummary } from './chatSessionSummary.ts';
import { getRecentMessagesForMemory } from './learningMemory.ts';
import type { LearningPlanStage } from './learningPlan.ts';

interface MessageLike {
  content: string;
  role: ChatRole;
}

interface RefreshPlan {
  key: string | null;
  shouldRun: boolean;
}

interface ChatPostProcessPlan {
  learningMemory: RefreshPlan;
  stageProgress: RefreshPlan;
  summary: RefreshPlan;
}

const MIN_SUMMARY_RECENT_MESSAGES = 6;
const MIN_SUMMARY_TOTAL_CHARACTERS = 220;
const MIN_MEMORY_RECENT_MESSAGES = 4;
const MIN_MEMORY_TOTAL_CHARACTERS = 140;
const MIN_MEMORY_USER_CHARACTERS = 60;
const MIN_MEMORY_USER_MESSAGES = 2;
const MIN_STAGE_PROGRESS_RECENT_MESSAGES = 4;
const MIN_STAGE_PROGRESS_TOTAL_CHARACTERS = 140;
const MIN_STAGE_PROGRESS_USER_MESSAGES = 2;

function countMessagesByRole(messages: MessageLike[], role: ChatRole) {
  return messages.filter((message) => message.role === role).length;
}

function getTotalCharacters(messages: MessageLike[]) {
  return messages.reduce((sum, message) => sum + message.content.length, 0);
}

function createHashKey(value: string) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(36);
}

function buildMessageFingerprint(prefix: string, messages: MessageLike[]) {
  const serialized = messages
    .map((message) => `${message.role}:${message.content}`)
    .join('\n');

  return `${prefix}:${createHashKey(serialized)}`;
}

function getSummaryRefreshPlan(messages: MessageLike[]): RefreshPlan {
  const recentMessages = getRecentMessagesForSessionSummary(messages);
  const shouldRun =
    messages.length >= 8 &&
    recentMessages.length >= MIN_SUMMARY_RECENT_MESSAGES &&
    getTotalCharacters(recentMessages) >= MIN_SUMMARY_TOTAL_CHARACTERS &&
    countMessagesByRole(recentMessages, 'user') >= 2 &&
    countMessagesByRole(recentMessages, 'assistant') >= 2;

  return {
    key: shouldRun ? buildMessageFingerprint('summary', recentMessages) : null,
    shouldRun,
  };
}

function getLearningMemoryRefreshPlan(messages: MessageLike[]): RefreshPlan {
  const recentMessages = getRecentMessagesForMemory(messages);
  const recentUserMessages = recentMessages.filter((message) => message.role === 'user');
  const shouldRun =
    recentMessages.length >= MIN_MEMORY_RECENT_MESSAGES &&
    recentUserMessages.length >= MIN_MEMORY_USER_MESSAGES &&
    getTotalCharacters(recentMessages) >= MIN_MEMORY_TOTAL_CHARACTERS &&
    getTotalCharacters(recentUserMessages) >= MIN_MEMORY_USER_CHARACTERS;

  return {
    key: shouldRun ? buildMessageFingerprint('memory', recentMessages) : null,
    shouldRun,
  };
}

function getStageProgressRefreshPlan(
  messages: MessageLike[],
  stageId: string | null | undefined,
  stageStatus: LearningPlanStage['status'] | null | undefined,
): RefreshPlan {
  if (!stageId || stageStatus === 'locked') {
    return {
      key: null,
      shouldRun: false,
    };
  }

  const recentMessages = getRecentMessagesForMemory(messages);
  const shouldRun =
    recentMessages.length >= MIN_STAGE_PROGRESS_RECENT_MESSAGES &&
    countMessagesByRole(recentMessages, 'user') >= MIN_STAGE_PROGRESS_USER_MESSAGES &&
    getTotalCharacters(recentMessages) >= MIN_STAGE_PROGRESS_TOTAL_CHARACTERS;

  return {
    key: shouldRun
      ? `${stageId}:${buildMessageFingerprint('stage', recentMessages)}`
      : null,
    shouldRun,
  };
}

export function buildChatPostProcessPlan(input: {
  messages: MessageLike[];
  stageId?: string | null;
  stageStatus?: LearningPlanStage['status'] | null;
}): ChatPostProcessPlan {
  return {
    learningMemory: getLearningMemoryRefreshPlan(input.messages),
    stageProgress: getStageProgressRefreshPlan(
      input.messages,
      input.stageId,
      input.stageStatus,
    ),
    summary: getSummaryRefreshPlan(input.messages),
  };
}
