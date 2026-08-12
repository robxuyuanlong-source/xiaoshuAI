import type { ChatRole } from './chatArtifacts.ts';
import {
  BRIEF_PATTERNS,
  CODE_PATTERNS,
  COMPARE_PATTERNS,
  CONCEPT_PATTERNS,
  DEPTH_GUIDANCE,
  DEPTH_LABELS,
  DETAILED_PATTERNS,
  FOLLOW_UP_PATTERNS,
  HINT_ONLY_PATTERNS,
  PROBLEM_SOLVING_PATTERNS,
  PROOF_PATTERNS,
  STAGE_TUTORING_PATTERNS,
  TASK_GUIDANCE,
  TASK_TYPE_LABELS,
} from './chatResponseStrategyData.ts';
import {
  CHAT_TEACHING_MODE_FOLLOWUP_GUIDANCE,
  CHAT_TEACHING_MODE_GUIDANCE,
  CHAT_TEACHING_MODE_RESPONSE_STYLE,
  getChatTeachingModeLabel,
  type ChatTeachingMode,
} from './chatTeachingMode.ts';
import {
  detectLearningDomainFromText,
  LEARNING_DOMAIN_FOLLOWUP_GUIDANCE,
  LEARNING_DOMAIN_GUIDANCE,
  LEARNING_DOMAIN_LABELS,
  LEARNING_DOMAIN_TASK_GUIDANCE,
  MATH_FORMULA_EXPLANATION_GUIDANCE,
  MATH_RESPONSE_STRUCTURE_GUIDANCE,
  type LearningDomain,
} from './learningDomain.ts';

export type ChatTaskType =
  | 'concept_explain'
  | 'problem_solving'
  | 'proof'
  | 'code_impl'
  | 'compare'
  | 'stage_tutoring'
  | 'free_chat';

export type ChatResponseDepth = 'brief' | 'standard' | 'detailed' | 'hint_only';

export interface ChatResponseStrategy {
  depth: ChatResponseDepth;
  domain: LearningDomain;
  isFollowUp: boolean;
  taskType: ChatTaskType;
  teachingMode: ChatTeachingMode;
}

interface ChatResponseStrategyInput {
  hasActiveLearningPlan: boolean;
  messages: Array<{
    content: string;
    role: ChatRole;
  }>;
  teachingMode: ChatTeachingMode;
}

function normalizeMessageText(value: string) {
  return value
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAny(value: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(value));
}

function getLatestUserMessage(
  messages: ChatResponseStrategyInput['messages'],
) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role !== 'user') {
      continue;
    }

    const normalized = normalizeMessageText(message.content);
    if (normalized) {
      return normalized;
    }
  }

  return '';
}

function detectTaskType(
  latestUserMessage: string,
  hasActiveLearningPlan: boolean,
): ChatTaskType {
  if (hasActiveLearningPlan && matchesAny(latestUserMessage, STAGE_TUTORING_PATTERNS)) {
    return 'stage_tutoring';
  }

  if (matchesAny(latestUserMessage, PROOF_PATTERNS)) {
    return 'proof';
  }

  if (matchesAny(latestUserMessage, COMPARE_PATTERNS)) {
    return 'compare';
  }

  if (matchesAny(latestUserMessage, CONCEPT_PATTERNS)) {
    return 'concept_explain';
  }

  if (matchesAny(latestUserMessage, PROBLEM_SOLVING_PATTERNS)) {
    return 'problem_solving';
  }

  if (matchesAny(latestUserMessage, CODE_PATTERNS)) {
    return 'code_impl';
  }

  if (hasActiveLearningPlan && /下一步|继续|开始学|开始这个阶段/i.test(latestUserMessage)) {
    return 'stage_tutoring';
  }

  return 'free_chat';
}

function detectDepth(
  latestUserMessage: string,
  teachingMode: ChatTeachingMode,
): ChatResponseDepth {
  if (teachingMode === 'hint') {
    return 'hint_only';
  }

  if (matchesAny(latestUserMessage, HINT_ONLY_PATTERNS)) {
    return 'hint_only';
  }

  if (matchesAny(latestUserMessage, BRIEF_PATTERNS)) {
    return 'brief';
  }

  if (matchesAny(latestUserMessage, DETAILED_PATTERNS)) {
    return 'detailed';
  }

  return 'standard';
}

function detectFollowUp(
  latestUserMessage: string,
  messages: ChatResponseStrategyInput['messages'],
  taskType: ChatTaskType,
) {
  if (taskType === 'stage_tutoring' && /我现在(正式开始|继续学习这个计划中的当前阶段)/i.test(latestUserMessage)) {
    return false;
  }

  const hasAssistantHistory = messages.some((message) => message.role === 'assistant');
  if (!hasAssistantHistory) {
    return false;
  }

  if (matchesAny(latestUserMessage, FOLLOW_UP_PATTERNS)) {
    return true;
  }

  return latestUserMessage.length <= 36 && /这|这里|刚才|上面|上一|那个/i.test(latestUserMessage);
}

export function detectChatResponseStrategy(
  input: ChatResponseStrategyInput,
): ChatResponseStrategy {
  const latestUserMessage = getLatestUserMessage(input.messages);
  const taskType = detectTaskType(latestUserMessage, input.hasActiveLearningPlan);
  const domain = detectLearningDomainFromText(latestUserMessage, taskType);
  const depth = detectDepth(latestUserMessage, input.teachingMode);

  return {
    depth,
    domain,
    isFollowUp: detectFollowUp(latestUserMessage, input.messages, taskType),
    taskType,
    teachingMode: input.teachingMode,
  };
}

export function buildChatResponseStrategyPrompt(
  input: ChatResponseStrategyInput,
) {
  const strategy = detectChatResponseStrategy(input);
  const parts = [
    '本轮回答还要遵守下面这组内部教学策略，请不要把这些标签原样输出给用户：',
    `- 任务类型：${TASK_TYPE_LABELS[strategy.taskType]}`,
    `- 当前领域：${LEARNING_DOMAIN_LABELS[strategy.domain]}`,
    `- 回答深度：${DEPTH_LABELS[strategy.depth]}`,
    `- 显式教学模式：${getChatTeachingModeLabel(strategy.teachingMode)}`,
    `- 当前交互：${strategy.isFollowUp ? '追问/局部展开' : '首轮或完整回答'}`,
    '',
    '统一执行原则：',
    '1. 模板只是内部骨架，不是固定台词；不要机械照着标题念。',
    '2. 先回答用户当前问题，再决定是否补背景、例子或扩展。',
    '3. 保持自然对话感，但不能丢掉关键教学步骤。',
  ];

  if (strategy.isFollowUp) {
    parts.push(
      '',
      '追问处理要求：',
      '1. 优先接住用户卡住的那个局部点，不要把整章从头重讲。',
      '2. 只补最必要的前置上下文；如果要回顾，控制在 1 到 2 句。',
      '3. 如果用户问“为什么”，重点解释依据和直觉；如果用户说“没懂”，换一种更小的例子或更慢的拆法。',
    );
  }

  parts.push(
    '',
    '显式教学模式要求：',
    ...CHAT_TEACHING_MODE_GUIDANCE[strategy.teachingMode],
  );
  parts.push('', '领域讲解要求：', ...LEARNING_DOMAIN_GUIDANCE[strategy.domain]);
  if (strategy.domain === 'math') {
    parts.push(
      '',
      '数学细讲稳定骨架：',
      ...MATH_RESPONSE_STRUCTURE_GUIDANCE,
      '',
      '遇到公式时的固定拆法：',
      ...MATH_FORMULA_EXPLANATION_GUIDANCE,
    );
  }
  parts.push(
    '',
    '显式教学模式下的回答风格强化：',
    ...CHAT_TEACHING_MODE_RESPONSE_STYLE[strategy.teachingMode],
  );
  parts.push('', '本轮深度要求：', ...DEPTH_GUIDANCE[strategy.depth]);
  parts.push('', '本轮建议骨架：', ...TASK_GUIDANCE[strategy.taskType]);
  const domainTaskGuidance =
    LEARNING_DOMAIN_TASK_GUIDANCE[strategy.domain][strategy.taskType];
  if (domainTaskGuidance.length > 0) {
    parts.push('', '领域化骨架补充：', ...domainTaskGuidance);
  }
  parts.push(
    '',
    '追问建议生成要求：',
    ...CHAT_TEACHING_MODE_FOLLOWUP_GUIDANCE[strategy.teachingMode],
    ...LEARNING_DOMAIN_FOLLOWUP_GUIDANCE[strategy.domain],
    '3. 仍然只输出 3 到 4 个问题，每行一个，不要解释。',
  );

  return parts.join('\n');
}
