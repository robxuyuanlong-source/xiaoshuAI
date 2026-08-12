import type { AgentToolName } from './agentWorkflow.ts';

/**
 * 导学环节的真实模型工具调用协议。
 *
 * 这里只保留与服务商无关的纯逻辑：工具声明、模型工具名与内部工具目录的映射、
 * 参数校验以及有界的调用循环。真正的网络请求与落库由 serverTutorToolPhase 注入，
 * 因此本文件可以在没有 API Key 的环境下被测试覆盖。
 *
 * 设计约束：
 * 1. 只暴露只读工具，模型无法通过工具改写学习计划、测评或记忆。
 * 2. 调用轮数与调用次数都有上限，避免模型陷入循环而拖垮首字延迟。
 * 3. 任何异常都降级为“不使用工具结果”，绝不阻塞正式回答。
 */

/** OpenAI 兼容接口要求函数名匹配 ^[a-zA-Z0-9_-]+$，因此模型侧使用下划线命名。 */
export const TUTOR_MODEL_TOOL_TO_CATALOG: Record<string, AgentToolName> = {
  knowledge_search: 'knowledge.search',
  learner_progress_read: 'profile.read',
};

export interface TutorToolDefinition {
  function: {
    description: string;
    name: string;
    parameters: {
      additionalProperties: false;
      properties: Record<string, { description: string; type: 'string' }>;
      required: string[];
      type: 'object';
    };
  };
  type: 'function';
}

export const TUTOR_TOOL_DEFINITIONS: TutorToolDefinition[] = [
  {
    function: {
      description:
        '检索系统内置的学习知识目录，返回相关知识点摘要、前置知识和可公开引用的来源链接。当学习者的问题涉及具体知识点、需要引用可靠来源，或需要确认前置知识时调用。',
      name: 'knowledge_search',
      parameters: {
        additionalProperties: false,
        properties: {
          knowledgePointTitle: {
            description: '可选。学习者问题对应的具体知识点名称，用于提高检索精度。',
            type: 'string',
          },
          query: {
            description: '检索关键词，使用学习者问题中的核心概念，不要整句照抄。',
            type: 'string',
          },
        },
        required: ['query'],
        type: 'object',
      },
    },
    type: 'function',
  },
  {
    function: {
      description:
        '读取学习者当前阶段最近一次测评结论与进度笔记（已有证据、薄弱点、建议动作）。当需要针对薄弱点讲解，或需要判断学习者当前掌握程度时调用。该工具不需要参数。',
      name: 'learner_progress_read',
      parameters: {
        additionalProperties: false,
        properties: {},
        required: [],
        type: 'object',
      },
    },
    type: 'function',
  },
];

export interface TutorToolCall {
  arguments: Record<string, unknown>;
  catalogToolName: AgentToolName | null;
  id: string;
  modelToolName: string;
  rejectionReason: string | null;
}

export interface TutorToolExecution {
  call: TutorToolCall;
  content: string;
  ok: boolean;
}

export type TutorPlannerMessage =
  | { content: string; role: 'assistant'; toolCalls: TutorToolCall[] }
  | { content: string; role: 'system' | 'user' }
  | { content: string; role: 'tool'; toolCallId: string };

export interface TutorPlannerCompletion {
  content: string | null;
  toolCalls: unknown;
}

export interface TutorToolPhaseResult {
  context: string | null;
  degradedReason: string | null;
  executions: TutorToolExecution[];
  rounds: number;
}

const DEFAULT_MAX_CALLS = 3;
const DEFAULT_MAX_ROUNDS = 2;
const MAX_TOOL_CONTENT_LENGTH = 1600;

export function resolveTutorToolCatalogName(modelToolName: unknown): AgentToolName | null {
  if (typeof modelToolName !== 'string') {
    return null;
  }

  return TUTOR_MODEL_TOOL_TO_CATALOG[modelToolName] ?? null;
}

/**
 * 把模型返回的原始 tool_calls 归一化。无法识别的调用不会被丢弃，
 * 而是带着拒绝原因保留下来，这样循环仍能为每个 tool_call_id 回一条结果消息，
 * 否则大多数服务商会因为缺少工具响应而在下一轮直接报错。
 */
export function parseTutorToolCalls(rawToolCalls: unknown): TutorToolCall[] {
  if (!Array.isArray(rawToolCalls)) {
    return [];
  }

  return rawToolCalls.flatMap((rawToolCall, index): TutorToolCall[] => {
    if (!rawToolCall || typeof rawToolCall !== 'object') {
      return [];
    }

    const record = rawToolCall as { function?: unknown; id?: unknown };
    const fn = (record.function ?? {}) as { arguments?: unknown; name?: unknown };
    const modelToolName = typeof fn.name === 'string' ? fn.name : '';
    const id = typeof record.id === 'string' && record.id ? record.id : `tool-call-${index + 1}`;
    const catalogToolName = resolveTutorToolCatalogName(modelToolName);

    if (!catalogToolName) {
      return [{
        arguments: {},
        catalogToolName: null,
        id,
        modelToolName,
        rejectionReason: `工具 ${modelToolName || '(未命名)'} 不在允许调用的列表中。`,
      }];
    }

    let parsedArguments: Record<string, unknown> = {};
    const rawArguments = fn.arguments;
    if (typeof rawArguments === 'string' && rawArguments.trim()) {
      try {
        const decoded = JSON.parse(rawArguments) as unknown;
        if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
          throw new Error('arguments is not an object');
        }
        parsedArguments = decoded as Record<string, unknown>;
      } catch {
        return [{
          arguments: {},
          catalogToolName,
          id,
          modelToolName,
          rejectionReason: '参数不是合法的 JSON 对象，请重新给出参数或直接作答。',
        }];
      }
    } else if (rawArguments && typeof rawArguments === 'object' && !Array.isArray(rawArguments)) {
      parsedArguments = rawArguments as Record<string, unknown>;
    }

    return [{
      arguments: parsedArguments,
      catalogToolName,
      id,
      modelToolName,
      rejectionReason: null,
    }];
  });
}

export function normalizeKnowledgeSearchArguments(args: Record<string, unknown>) {
  const rawQuery = typeof args.query === 'string' ? args.query.replace(/\s+/g, ' ').trim() : '';
  if (!rawQuery) {
    return null;
  }

  const rawTitle =
    typeof args.knowledgePointTitle === 'string'
      ? args.knowledgePointTitle.replace(/\s+/g, ' ').trim()
      : '';

  return {
    knowledgePointTitle: rawTitle ? rawTitle.slice(0, 120) : null,
    query: rawQuery.slice(0, 200),
  };
}

/** 明确不需要额外资料的口语化跟进语，用来省掉一次调度往返，避免拖长首字延迟。 */
const TRIVIAL_FOLLOW_UP =
  /^(继续|好|好的|嗯+|ok|okay|谢谢|明白|明白了|懂了|懂|是|是的|对|对的|不用|不用了)[。.!！?？,，~～\s]*$/i;

export function shouldRunTutorToolPhase(messages: { content: string; role: string }[]) {
  const lastUserMessage = [...messages]
    .reverse()
    .find((message) => message.role === 'user' && typeof message.content === 'string' && message.content.trim());
  if (!lastUserMessage) {
    return false;
  }

  const text = lastUserMessage.content.trim();

  return !(text.length <= 8 && TRIVIAL_FOLLOW_UP.test(text));
}

export function buildTutorToolPlannerPrompt(input: {
  currentStageTitle: string | null;
  maxCalls?: number;
}) {
  const maxCalls = input.maxCalls ?? DEFAULT_MAX_CALLS;

  return [
    '你是“晓数”导学系统的工具调度器，不是导师本人。',
    '你的唯一任务：判断在正式回答学习者之前，是否需要调用内部只读工具补充材料。',
    '',
    '规则：',
    '1. 只输出工具调用，不要输出任何面向学习者的讲解、寒暄或计划说明。',
    '2. 学习者问题涉及具体知识点、需要可靠来源，或需要确认前置知识时，调用 knowledge_search。',
    '3. 需要针对薄弱点讲解，或需要知道学习者当前掌握程度时，调用 learner_progress_read。',
    '4. 如果现有上下文已足够回答，不要调用任何工具，直接返回空回复。',
    `5. 本轮最多调用 ${maxCalls} 次工具，不要用相同参数重复调用同一个工具。`,
    '6. 工具只读，不会改动学习计划、测评或长期记忆，不要试图用工具写入数据。',
    input.currentStageTitle
      ? `学习者当前学习阶段：${input.currentStageTitle}`
      : '学习者当前没有进行中的阶段计划。',
  ].join('\n');
}

/** 把工具结果拼成注入正式回答的上下文段落。没有成功结果时返回 null，调用方直接走原路径。 */
export function formatTutorToolContext(executions: TutorToolExecution[]) {
  const usable = executions.filter((execution) => execution.ok && execution.content.trim());
  if (!usable.length) {
    return null;
  }

  return [
    '本轮回答前，系统已按你的请求调用内部只读工具，结果如下。请直接把这些材料融入讲解，不要复述本节标题，也不要向学习者描述调用过程：',
    ...usable.map((execution) => [
      `【工具 ${execution.call.catalogToolName}】`,
      execution.content.trim().slice(0, MAX_TOOL_CONTENT_LENGTH),
    ].join('\n')),
    '如果上面出现了来源链接，请在回答末尾用“参考来源”列出对应链接；如果没有出现，不要自己编造来源。',
  ].join('\n\n');
}

/** 判断错误是否来自“模型/网关不支持工具调用”，用于在遥测里区分降级原因。 */
export function isToolCallingUnsupportedError(error: unknown) {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const candidate = error as { code?: unknown; message?: unknown; status?: unknown };
  const status = typeof candidate.status === 'number' ? candidate.status : 0;
  const text = `${typeof candidate.code === 'string' ? candidate.code : ''} ${
    typeof candidate.message === 'string' ? candidate.message : ''
  }`.toLowerCase();

  if (status !== 0 && status !== 400 && status !== 404 && status !== 422 && status !== 501) {
    return false;
  }

  return (
    /tool|function/.test(text) &&
    /not support|unsupported|unsupported_value|not available|unrecognized|unknown|invalid/.test(text)
  );
}

export function describeTutorToolPhaseError(error: unknown) {
  if (isToolCallingUnsupportedError(error)) {
    return 'tool_calling_unsupported';
  }

  if (error instanceof Error) {
    return error.name === 'Error' ? 'tool_phase_error' : error.name.slice(0, 60);
  }

  return 'tool_phase_error';
}

/**
 * 有界的工具调用循环。createCompletion 与 executeTool 都由调用方注入，
 * 任何一次 createCompletion 失败都会立即降级返回已经拿到的结果，而不是抛错。
 */
export async function runTutorToolPhase(input: {
  createCompletion: (messages: TutorPlannerMessage[]) => Promise<TutorPlannerCompletion>;
  executeTool: (call: TutorToolCall) => Promise<{ content: string; ok: boolean }>;
  maxCalls?: number;
  maxRounds?: number;
  messages: TutorPlannerMessage[];
}): Promise<TutorToolPhaseResult> {
  const maxCalls = input.maxCalls ?? DEFAULT_MAX_CALLS;
  const maxRounds = input.maxRounds ?? DEFAULT_MAX_ROUNDS;
  const conversation: TutorPlannerMessage[] = [...input.messages];
  const executions: TutorToolExecution[] = [];
  const seenSignatures = new Set<string>();
  let degradedReason: string | null = null;
  let rounds = 0;

  for (let round = 0; round < maxRounds; round += 1) {
    let completion: TutorPlannerCompletion;
    try {
      completion = await input.createCompletion(conversation);
    } catch (error) {
      degradedReason = describeTutorToolPhaseError(error);
      break;
    }

    rounds += 1;
    const calls = parseTutorToolCalls(completion.toolCalls);
    if (!calls.length) {
      break;
    }

    conversation.push({ content: completion.content ?? '', role: 'assistant', toolCalls: calls });

    for (const call of calls) {
      if (call.rejectionReason) {
        conversation.push({ content: call.rejectionReason, role: 'tool', toolCallId: call.id });
        continue;
      }

      const signature = `${call.modelToolName}:${JSON.stringify(call.arguments)}`;
      if (seenSignatures.has(signature)) {
        conversation.push({
          content: '该工具已用相同参数调用过，请不要重复调用，直接作答。',
          role: 'tool',
          toolCallId: call.id,
        });
        continue;
      }

      if (executions.length >= maxCalls) {
        conversation.push({
          content: '已达到本轮工具调用上限，请基于已有材料直接作答。',
          role: 'tool',
          toolCallId: call.id,
        });
        continue;
      }

      seenSignatures.add(signature);
      let execution: TutorToolExecution;
      try {
        const outcome = await input.executeTool(call);
        execution = { call, content: outcome.content, ok: outcome.ok };
      } catch (error) {
        execution = {
          call,
          content: `工具执行失败：${describeTutorToolPhaseError(error)}`,
          ok: false,
        };
      }

      executions.push(execution);
      conversation.push({ content: execution.content, role: 'tool', toolCallId: call.id });
    }

    if (executions.length >= maxCalls) {
      break;
    }
  }

  return {
    context: formatTutorToolContext(executions),
    degradedReason,
    executions,
    rounds,
  };
}
