import {
  AGENT_TOOL_CATALOG,
  type AgentToolName,
  type AgentWorkflowStatus,
} from './agentWorkflow.ts';
import type { AgentWorkflowEvent } from './serverAgentWorkflowStore.ts';

export const AGENT_WORKFLOW_STEP_LABELS: Record<AgentWorkflowStatus, string> = {
  assessing: '阶段测评',
  completed: '任务完成',
  diagnosing: '基线诊断',
  experimenting: '交互实验',
  failed: '执行失败',
  intake: '目标接收',
  planning: '阶段规划',
  practicing: '针对练习',
  reporting: '报告生成',
  teaching: '导学讲解',
  updating_memory: '记忆更新',
};

const AGENT_WORKFLOW_TYPE_LABELS: Record<string, string> = {
  learning_cycle: '学习闭环',
  tutoring: '导学会话',
};

const DEFAULT_MAX_GROUPS = 6;
const DEFAULT_MAX_STEPS_PER_GROUP = 12;

export type AgentTraceStatus = 'completed' | 'failed' | 'running';

export interface AgentTraceStep {
  durationLabel: string;
  durationMs: number | null;
  errorCode: string | null;
  id: string;
  inputSummary: string;
  resultSummary: string | null;
  startedAt: number;
  status: AgentTraceStatus;
  stepLabel: string;
  toolLabel: string;
  toolName: AgentToolName;
}

export interface AgentTraceGroup {
  endedAt: number;
  failedCount: number;
  id: string;
  startedAt: number;
  status: AgentTraceStatus;
  steps: AgentTraceStep[];
  totalDurationLabel: string;
  totalDurationMs: number;
  truncated: boolean;
  typeLabel: string;
  workflowType: string;
}

export interface AgentTraceSummary {
  failedGroupCount: number;
  groupCount: number;
  stepCount: number;
  toolCount: number;
}

export function formatAgentTraceDuration(durationMs: number | null) {
  if (durationMs === null || !Number.isFinite(durationMs) || durationMs < 0) {
    return '耗时未记录';
  }
  if (durationMs < 1000) {
    return `${Math.round(durationMs)} 毫秒`;
  }
  if (durationMs < 60_000) {
    return `${(durationMs / 1000).toFixed(1)} 秒`;
  }
  const minutes = Math.floor(durationMs / 60_000);
  const seconds = Math.round((durationMs % 60_000) / 1000);
  return seconds ? `${minutes} 分 ${seconds} 秒` : `${minutes} 分`;
}

export function describeAgentWorkflowType(workflowType: string) {
  return AGENT_WORKFLOW_TYPE_LABELS[workflowType] ?? workflowType;
}

function resolveGroupStatus(steps: AgentTraceStep[]): AgentTraceStatus {
  if (steps.some((step) => step.status === 'failed')) return 'failed';
  if (steps.some((step) => step.status === 'running')) return 'running';
  return 'completed';
}

function toTraceStep(event: AgentWorkflowEvent): AgentTraceStep {
  return {
    durationLabel: formatAgentTraceDuration(event.durationMs),
    durationMs: event.durationMs,
    errorCode: event.errorCode,
    id: event.id,
    inputSummary: event.inputSummary,
    resultSummary: event.resultSummary,
    startedAt: event.createdAt,
    status: event.status,
    stepLabel: AGENT_WORKFLOW_STEP_LABELS[event.step] ?? event.step,
    toolLabel: AGENT_TOOL_CATALOG[event.toolName] ?? event.toolName,
    toolName: event.toolName,
  };
}

/**
 * 把扁平的工具事件还原成按任务分组的调用链：组内按发生顺序排列，组间按最近活动排列。
 * 事件来源已经做过截断和脱敏，这里只负责分组和展示口径，不再触碰原始输入输出。
 */
export function buildAgentTraceGroups(
  events: AgentWorkflowEvent[],
  options: { maxGroups?: number; maxStepsPerGroup?: number } = {},
): AgentTraceGroup[] {
  const maxGroups = Math.max(1, options.maxGroups ?? DEFAULT_MAX_GROUPS);
  const maxStepsPerGroup = Math.max(1, options.maxStepsPerGroup ?? DEFAULT_MAX_STEPS_PER_GROUP);
  const grouped = new Map<string, AgentWorkflowEvent[]>();

  for (const event of events) {
    const bucket = grouped.get(event.workflowId);
    if (bucket) {
      bucket.push(event);
      continue;
    }
    grouped.set(event.workflowId, [event]);
  }

  const groups: AgentTraceGroup[] = [];
  for (const [workflowId, bucket] of grouped) {
    const ordered = [...bucket].sort((left, right) => left.createdAt - right.createdAt);
    const steps = ordered.slice(0, maxStepsPerGroup).map(toTraceStep);
    if (!steps.length) continue;
    groups.push({
      endedAt: ordered[ordered.length - 1].createdAt,
      failedCount: steps.filter((step) => step.status === 'failed').length,
      id: workflowId,
      startedAt: ordered[0].createdAt,
      status: resolveGroupStatus(steps),
      steps,
      totalDurationLabel: formatAgentTraceDuration(
        steps.reduce((total, step) => total + (step.durationMs ?? 0), 0),
      ),
      totalDurationMs: steps.reduce((total, step) => total + (step.durationMs ?? 0), 0),
      truncated: ordered.length > steps.length,
      typeLabel: describeAgentWorkflowType(ordered[0].workflowType),
      workflowType: ordered[0].workflowType,
    });
  }

  return groups.sort((left, right) => right.endedAt - left.endedAt).slice(0, maxGroups);
}

export function summarizeAgentTrace(groups: AgentTraceGroup[]): AgentTraceSummary {
  const toolNames = new Set<AgentToolName>();
  let stepCount = 0;
  for (const group of groups) {
    for (const step of group.steps) {
      toolNames.add(step.toolName);
      stepCount += 1;
    }
  }
  return {
    failedGroupCount: groups.filter((group) => group.status === 'failed').length,
    groupCount: groups.length,
    stepCount,
    toolCount: toolNames.size,
  };
}
