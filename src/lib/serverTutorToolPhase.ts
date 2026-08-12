import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';
import {
  buildTutorToolPlannerPrompt,
  describeTutorToolPhaseError,
  normalizeKnowledgeSearchArguments,
  runTutorToolPhase,
  shouldRunTutorToolPhase,
  TUTOR_TOOL_DEFINITIONS,
  type TutorPlannerMessage,
  type TutorToolCall,
  type TutorToolPhaseResult,
} from './agentToolCalling.ts';
import { getCurrentLearningPlanStage } from './learningPlan.ts';
import {
  formatLearningKnowledgeContext,
  searchLearningKnowledge,
  summarizeKnowledgeSearchTelemetry,
} from './learningKnowledgeBase.ts';
import type { LearningDirection } from './learningProfile.ts';
import { readOpenAIChatCompletionConfig, readOpenAIClientConfig } from './modelConfig.ts';
import { getOpenAIClient } from './openaiClient.ts';
import { runAgentTool } from './serverAgentWorkflowStore.ts';
import { readCurrentLearningPlan } from './serverLearningPlanStore.ts';
import { createTelemetrySpan } from './telemetry.ts';

/**
 * 导学环节的模型工具调用阶段（服务端接线）。
 *
 * 正式回答仍然是单次流式请求；这里在流式请求之前插入一次非流式的调度请求，
 * 由模型自己决定是否调用只读工具。工具结果只作为上下文注入系统提示，
 * 不回放 tool 消息，避免部分服务商在没有 tools 参数时拒绝 role=tool 消息。
 */

const DEFAULT_TOOL_PHASE_TIMEOUT_MS = 12_000;
const MAX_PLANNER_HISTORY = 6;
const MAX_PLANNER_MESSAGE_LENGTH = 1200;

export interface ChatTutorToolPhaseInput {
  learningDirection: LearningDirection | null;
  messages: { content: string; role: string }[];
  planGoal: string | null;
  stageTitle: string | null;
  userId: string;
  workflowId: string;
}

function parseTimeoutMs() {
  const raw = process.env.TUTOR_TOOL_PHASE_TIMEOUT_MS;
  if (!raw) {
    return DEFAULT_TOOL_PHASE_TIMEOUT_MS;
  }

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1_000 ? parsed : DEFAULT_TOOL_PHASE_TIMEOUT_MS;
}

/** 工具调用阶段是可关闭的：Demo 无 Key、显式关闭或模型不支持时都走原确定性路径。 */
export function isTutorToolPhaseEnabled() {
  if (process.env.TUTOR_TOOL_CALLING === 'off') {
    return false;
  }

  if (process.env.DEMO_MODE === 'true') {
    return false;
  }

  return Boolean(readOpenAIClientConfig().apiKey);
}

function toPlannerHistory(messages: { content: string; role: string }[]): TutorPlannerMessage[] {
  return messages
    .filter((message) => typeof message.content === 'string' && message.content.trim())
    .slice(-MAX_PLANNER_HISTORY)
    .map((message): TutorPlannerMessage => {
      const content = message.content.trim().slice(0, MAX_PLANNER_MESSAGE_LENGTH);

      return message.role === 'assistant'
        ? { content, role: 'assistant', toolCalls: [] }
        : { content, role: 'user' };
    });
}

function toChatCompletionMessages(messages: TutorPlannerMessage[]): ChatCompletionMessageParam[] {
  return messages.map((message): ChatCompletionMessageParam => {
    if (message.role === 'tool') {
      return { content: message.content, role: 'tool', tool_call_id: message.toolCallId };
    }

    if (message.role === 'assistant') {
      const toolCalls = message.toolCalls.map((call) => ({
        function: { arguments: JSON.stringify(call.arguments), name: call.modelToolName },
        id: call.id,
        type: 'function' as const,
      }));

      return toolCalls.length
        ? { content: message.content, role: 'assistant', tool_calls: toolCalls }
        : { content: message.content, role: 'assistant' };
    }

    return { content: message.content, role: message.role };
  });
}

async function executeKnowledgeSearch(input: {
  call: TutorToolCall;
  learningDirection: LearningDirection | null;
  userId: string;
  workflowId: string;
}) {
  const args = normalizeKnowledgeSearchArguments(input.call.arguments);
  if (!args) {
    return { content: '缺少 query 参数，请补充检索关键词后重试，或直接作答。', ok: false };
  }

  const span = createTelemetrySpan('knowledge.search', {
    direction: input.learningDirection,
    invokedBy: 'model_tool_call',
  });
  const tool = await runAgentTool({
    execute: async () =>
      searchLearningKnowledge({
        direction: input.learningDirection,
        goal: args.query,
        knowledgePointTitle: args.knowledgePointTitle,
      }),
    payload: {
      hasKnowledgePointTitle: Boolean(args.knowledgePointTitle),
      invokedBy: 'model_tool_call',
      query: args.query,
    },
    step: 'teaching',
    toolName: 'knowledge.search',
    userId: input.userId,
    workflowId: input.workflowId,
    workflowType: 'tutoring',
  });
  // 命中率埋点：模型自主检索最容易暴露目录覆盖不足，未命中同样要上报。
  span.end(summarizeKnowledgeSearchTelemetry(tool.result));

  return { content: formatLearningKnowledgeContext(tool.result), ok: tool.result.matched };
}

async function executeLearnerProgressRead(input: {
  userId: string;
  workflowId: string;
}) {
  const tool = await runAgentTool({
    execute: async () => {
      const plan = await readCurrentLearningPlan(input.userId);
      const stage = getCurrentLearningPlanStage(plan);
      if (!plan || !stage) {
        return { lines: ['学习者当前没有进行中的阶段计划，没有可用的阶段测评结论。'], matched: false };
      }

      const lines = [
        `当前阶段：第 ${stage.stageIndex + 1} 阶段 ${stage.title}（状态 ${stage.status}）`,
      ];

      if (stage.latestAttempt) {
        lines.push(
          `最近一次测评结果：${stage.latestAttempt.result}，总体得分 ${stage.latestAttempt.evaluation.overallScore}`,
          `测评结论：${stage.latestAttempt.evaluation.summary}`,
        );
        const gaps = stage.latestAttempt.evaluation.objectives
          .filter((objective) => objective.status !== 'pass')
          .flatMap((objective) => objective.gaps);
        if (gaps.length) {
          lines.push(`未达标目标的缺口：${gaps.slice(0, 6).join('；')}`);
        }
      } else {
        lines.push('最近一次测评：本阶段还没有正式测评记录。');
      }

      if (stage.latestProgressNote) {
        lines.push(`进度摘要：${stage.latestProgressNote.summary}`);
        if (stage.latestProgressNote.weakPoints.length) {
          lines.push(`当前薄弱点：${stage.latestProgressNote.weakPoints.join('；')}`);
        }
        if (stage.latestProgressNote.recommendedNextActions.length) {
          lines.push(`建议动作：${stage.latestProgressNote.recommendedNextActions.join('；')}`);
        }
      } else {
        lines.push('进度摘要：暂无稳定的阶段进度证据。');
      }

      return { lines, matched: true };
    },
    payload: { invokedBy: 'model_tool_call' },
    step: 'teaching',
    toolName: 'profile.read',
    userId: input.userId,
    workflowId: input.workflowId,
    workflowType: 'tutoring',
  });

  return {
    content: ['学习者阶段进度（只读，仅用于个性化讲解）：', ...tool.result.lines].join('\n'),
    ok: tool.result.matched,
  };
}

export async function runChatTutorToolPhase(
  input: ChatTutorToolPhaseInput,
): Promise<TutorToolPhaseResult> {
  const plannerMessages: TutorPlannerMessage[] = [
    {
      content: [
        buildTutorToolPlannerPrompt({ currentStageTitle: input.stageTitle }),
        input.planGoal ? `学习者总目标：${input.planGoal}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
      role: 'system',
    },
    ...toPlannerHistory(input.messages),
  ];

  const completionConfig = readOpenAIChatCompletionConfig();
  const openai = getOpenAIClient();
  const timeoutMs = parseTimeoutMs();

  return runTutorToolPhase({
    createCompletion: async (messages) => {
      const completion = await openai.chat.completions.create(
        {
          ...completionConfig,
          messages: toChatCompletionMessages(messages),
          stream: false,
          temperature: 0,
          tool_choice: 'auto',
          tools: TUTOR_TOOL_DEFINITIONS as unknown as ChatCompletionTool[],
        },
        { signal: AbortSignal.timeout(timeoutMs) },
      );
      const message = completion.choices[0]?.message;

      return { content: message?.content ?? null, toolCalls: message?.tool_calls };
    },
    executeTool: async (call) => {
      if (call.modelToolName === 'knowledge_search') {
        return executeKnowledgeSearch({
          call,
          learningDirection: input.learningDirection,
          userId: input.userId,
          workflowId: input.workflowId,
        });
      }

      return executeLearnerProgressRead({
        userId: input.userId,
        workflowId: input.workflowId,
      });
    },
    messages: plannerMessages,
  });
}

/** 阶段整体失败时也只降级，不影响正式回答。 */
export async function runChatTutorToolPhaseSafely(
  input: ChatTutorToolPhaseInput,
): Promise<TutorToolPhaseResult> {
  if (!isTutorToolPhaseEnabled()) {
    return { context: null, degradedReason: 'tool_phase_disabled', executions: [], rounds: 0 };
  }

  if (!shouldRunTutorToolPhase(input.messages)) {
    return { context: null, degradedReason: 'tool_phase_skipped', executions: [], rounds: 0 };
  }

  try {
    return await runChatTutorToolPhase(input);
  } catch (error) {
    return {
      context: null,
      degradedReason: describeTutorToolPhaseError(error),
      executions: [],
      rounds: 0,
    };
  }
}
