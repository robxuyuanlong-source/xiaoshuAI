export const AGENT_TOOL_CATALOG = {
  'profile.read': '读取成人学习档案和目标上下文',
  'diagnosis.score': '计算基线准备度和建议起点',
  'knowledge.search': '检索课程知识目录与前置关系',
  'plan.generate': '生成并校验阶段学习计划',
  'tutor.teach': '围绕当前阶段组织教学回应',
  'interactive.select': '匹配交互实验模板',
  'practice.create': '生成针对性练习入口',
  'assessment.create': '生成并校验阶段测评题目',
  'assessment.grade': '依据量规评估阶段表现',
  'memory.update': '将学习证据和薄弱点写入长期记忆',
  'report.build': '生成个人学习报告和回流动作',
} as const;

export type AgentToolName = keyof typeof AGENT_TOOL_CATALOG;
export type AgentWorkflowStatus =
  | 'intake'
  | 'diagnosing'
  | 'planning'
  | 'teaching'
  | 'experimenting'
  | 'practicing'
  | 'assessing'
  | 'updating_memory'
  | 'reporting'
  | 'completed'
  | 'failed';

const ALLOWED_TRANSITIONS: Record<AgentWorkflowStatus, AgentWorkflowStatus[]> = {
  intake: ['diagnosing', 'planning', 'failed'],
  diagnosing: ['planning', 'failed'],
  planning: ['teaching', 'failed'],
  teaching: ['experimenting', 'practicing', 'assessing', 'failed'],
  experimenting: ['practicing', 'assessing', 'failed'],
  practicing: ['assessing', 'failed'],
  assessing: ['updating_memory', 'failed'],
  updating_memory: ['reporting', 'teaching', 'completed', 'failed'],
  reporting: ['teaching', 'completed', 'failed'],
  completed: [],
  failed: ['intake'],
};

export function canTransitionAgentWorkflow(
  current: AgentWorkflowStatus,
  next: AgentWorkflowStatus,
) {
  return current === next || ALLOWED_TRANSITIONS[current].includes(next);
}

const SENSITIVE_KEY = /(password|passcode|token|api.?key|secret|authorization|conversation|attachment)/i;

function summarizeValue(value: unknown, key = ''): unknown {
  if (SENSITIVE_KEY.test(key)) return '[REDACTED]';
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim().slice(0, 160);
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return value;
  if (Array.isArray(value)) return `[${value.length} items]`;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .slice(0, 12)
        .map(([childKey, childValue]) => [childKey, summarizeValue(childValue, childKey)]),
    );
  }
  return undefined;
}

export function summarizeAgentPayload(value: unknown) {
  return JSON.stringify(summarizeValue(value)).slice(0, 1200);
}
