import type { ChatRole } from './chatArtifacts';

export interface LearningMemory {
  version: 1;
  updatedAt: number;
  currentLevel: string | null;
  preferredStyles: string[];
  masteredConcepts: string[];
  weakPoints: string[];
  recentGoals: string[];
}

export interface LearningMemorySection {
  items: string[];
  label: string;
}

export interface LearningMemorySourceMessage {
  content: string;
  role: ChatRole;
}

const MAX_ITEM_LENGTH = 36;
const MAX_LIST_ITEMS = 6;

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

export function createEmptyLearningMemory(): LearningMemory {
  return {
    version: 1,
    updatedAt: Date.now(),
    currentLevel: null,
    preferredStyles: [],
    masteredConcepts: [],
    weakPoints: [],
    recentGoals: [],
  };
}

export function normalizeLearningMemory(value: unknown): LearningMemory {
  const fallback = createEmptyLearningMemory();

  if (!value || typeof value !== 'object') {
    return fallback;
  }

  const candidate = value as Partial<LearningMemory>;

  return {
    version: 1,
    updatedAt:
      typeof candidate.updatedAt === 'number' ? candidate.updatedAt : fallback.updatedAt,
    currentLevel: normalizeString(candidate.currentLevel) ?? null,
    preferredStyles: normalizeStringList(candidate.preferredStyles),
    masteredConcepts: normalizeStringList(candidate.masteredConcepts),
    weakPoints: normalizeStringList(candidate.weakPoints),
    recentGoals: normalizeStringList(candidate.recentGoals),
  };
}

export function hasLearningMemory(memory: LearningMemory) {
  return Boolean(
    memory.currentLevel ||
      memory.preferredStyles.length > 0 ||
      memory.masteredConcepts.length > 0 ||
      memory.weakPoints.length > 0 ||
      memory.recentGoals.length > 0,
  );
}

export function getLearningMemorySections(memory: LearningMemory): LearningMemorySection[] {
  const sections: LearningMemorySection[] = [];

  if (memory.currentLevel) {
    sections.push({
      label: '当前水平',
      items: [memory.currentLevel],
    });
  }

  if (memory.preferredStyles.length > 0) {
    sections.push({
      label: '偏好讲法',
      items: memory.preferredStyles,
    });
  }

  if (memory.masteredConcepts.length > 0) {
    sections.push({
      label: '已掌握',
      items: memory.masteredConcepts,
    });
  }

  if (memory.weakPoints.length > 0) {
    sections.push({
      label: '薄弱点',
      items: memory.weakPoints,
    });
  }

  if (memory.recentGoals.length > 0) {
    sections.push({
      label: '最近目标',
      items: memory.recentGoals,
    });
  }

  return sections;
}

export function formatLearningMemoryForPrompt(memory: LearningMemory) {
  const sections = getLearningMemorySections(memory);

  if (sections.length === 0) {
    return '暂无稳定长期记忆。';
  }

  return sections
    .map((section) => `- ${section.label}：${section.items.join('；')}`)
    .join('\n');
}

export function sanitizeMessageForMemory(content: string) {
  return content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getRecentMessagesForMemory(
  messages: LearningMemorySourceMessage[],
  maxMessages = 8,
) {
  return messages
    .flatMap((message) => {
      if (
        !message ||
        (message.role !== 'user' && message.role !== 'assistant') ||
        typeof message.content !== 'string'
      ) {
        return [];
      }

      return [
        {
          role: message.role,
          content: sanitizeMessageForMemory(message.content),
        },
      ];
    })
    .filter((message) => message.content)
    .slice(-maxMessages);
}
