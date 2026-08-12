/**
 * 覆盖导学环节的真实模型工具调用协议：模型自主选择工具、越界工具被拒绝、
 * 调用次数与轮数有上限、任何异常都降级为不使用工具结果。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  buildTutorToolPlannerPrompt,
  describeTutorToolPhaseError,
  formatTutorToolContext,
  isToolCallingUnsupportedError,
  normalizeKnowledgeSearchArguments,
  parseTutorToolCalls,
  resolveTutorToolCatalogName,
  runTutorToolPhase,
  shouldRunTutorToolPhase,
  TUTOR_TOOL_DEFINITIONS,
} from '../src/lib/agentToolCalling.ts';
import { AGENT_TOOL_CATALOG } from '../src/lib/agentWorkflow.ts';

const root = process.cwd();

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

function toolCall(id, name, args) {
  return { function: { arguments: JSON.stringify(args), name }, id, type: 'function' };
}

function stubCompletion(...rounds) {
  const queue = [...rounds];
  return async () => {
    const next = queue.shift();
    if (next instanceof Error) {
      throw next;
    }

    return next ?? { content: '', toolCalls: [] };
  };
}

test('工具声明符合服务商命名限制，且每个工具都映射到内部工具目录', () => {
  const catalogNames = Object.keys(AGENT_TOOL_CATALOG);

  for (const definition of TUTOR_TOOL_DEFINITIONS) {
    assert.equal(definition.type, 'function');
    assert.match(definition.function.name, /^[a-zA-Z0-9_-]{1,64}$/);
    assert.ok(definition.function.description.length > 20, '工具描述要足够模型判断何时调用');

    const catalogName = resolveTutorToolCatalogName(definition.function.name);
    assert.ok(catalogName, `${definition.function.name} 必须映射到内部工具目录`);
    assert.ok(catalogNames.includes(catalogName), `${catalogName} 必须存在于 AGENT_TOOL_CATALOG`);
  }

  assert.equal(resolveTutorToolCatalogName('plan_generate'), null);
  assert.equal(resolveTutorToolCatalogName(undefined), null);
});

test('只暴露只读工具，不暴露任何会改写学习数据的工具', () => {
  const exposed = TUTOR_TOOL_DEFINITIONS.map((definition) =>
    resolveTutorToolCatalogName(definition.function.name),
  );

  for (const mutatingTool of [
    'plan.generate',
    'assessment.create',
    'assessment.grade',
    'memory.update',
    'report.build',
  ]) {
    assert.ok(!exposed.includes(mutatingTool), `${mutatingTool} 不应开放给模型调用`);
  }
});

test('原始 tool_calls 归一化：越界工具与坏参数都保留 id 并带上拒绝原因', () => {
  const calls = parseTutorToolCalls([
    toolCall('call-1', 'knowledge_search', { query: '卷积核 感受野' }),
    { function: { arguments: '{not json', name: 'knowledge_search' }, id: 'call-2' },
    toolCall('call-3', 'memory_update', { weakPoints: ['x'] }),
    'not-an-object',
  ]);

  assert.equal(calls.length, 3);
  assert.deepEqual(calls[0].arguments, { query: '卷积核 感受野' });
  assert.equal(calls[0].catalogToolName, 'knowledge.search');
  assert.equal(calls[0].rejectionReason, null);
  assert.match(calls[1].rejectionReason, /JSON/);
  assert.equal(calls[2].catalogToolName, null);
  assert.match(calls[2].rejectionReason, /不在允许调用的列表/);
  assert.deepEqual(parseTutorToolCalls(undefined), []);
});

test('检索参数校验：缺少 query 直接判为无效，过长输入被截断', () => {
  assert.equal(normalizeKnowledgeSearchArguments({}), null);
  assert.equal(normalizeKnowledgeSearchArguments({ query: '   ' }), null);
  assert.deepEqual(
    normalizeKnowledgeSearchArguments({ knowledgePointTitle: ' 卷积 \n 基础 ', query: ' 感受野\t计算 ' }),
    { knowledgePointTitle: '卷积 基础', query: '感受野 计算' },
  );
  assert.equal(normalizeKnowledgeSearchArguments({ query: '词'.repeat(400) }).query.length, 200);
});

test('模型自主调用两个工具后进入回答，结果被拼成可注入的上下文', async () => {
  const executed = [];
  const result = await runTutorToolPhase({
    createCompletion: stubCompletion(
      {
        content: null,
        toolCalls: [
          toolCall('call-1', 'knowledge_search', { query: '卷积核' }),
          toolCall('call-2', 'learner_progress_read', {}),
        ],
      },
      { content: '', toolCalls: [] },
    ),
    executeTool: async (call) => {
      executed.push(call.catalogToolName);
      return { content: `${call.catalogToolName} 结果`, ok: true };
    },
    messages: [{ content: 'planner', role: 'system' }],
  });

  assert.deepEqual(executed, ['knowledge.search', 'profile.read']);
  assert.equal(result.rounds, 2);
  assert.equal(result.degradedReason, null);
  assert.match(result.context, /【工具 knowledge\.search】/);
  assert.match(result.context, /【工具 profile\.read】/);
  assert.match(result.context, /参考来源/);
});

test('模型不调用工具时不产生上下文，正式回答走原路径', async () => {
  const result = await runTutorToolPhase({
    createCompletion: stubCompletion({ content: '', toolCalls: [] }),
    executeTool: async () => {
      throw new Error('should not execute');
    },
    messages: [{ content: 'planner', role: 'system' }],
  });

  assert.equal(result.rounds, 1);
  assert.equal(result.context, null);
  assert.deepEqual(result.executions, []);
});

test('调用次数、重复参数和轮数都有上限', async () => {
  let executeCount = 0;
  const result = await runTutorToolPhase({
    createCompletion: async () => ({
      content: null,
      toolCalls: [
        toolCall('call-1', 'knowledge_search', { query: '同一个问题' }),
        toolCall('call-2', 'knowledge_search', { query: '同一个问题' }),
        toolCall('call-3', 'knowledge_search', { query: '第二个问题' }),
      ],
    }),
    executeTool: async (call) => {
      executeCount += 1;
      return { content: `结果 ${call.id}`, ok: true };
    },
    maxCalls: 2,
    maxRounds: 5,
    messages: [{ content: 'planner', role: 'system' }],
  });

  assert.equal(executeCount, 2, '相同参数只执行一次，且总次数不超过 maxCalls');
  assert.equal(result.rounds, 1, '达到调用上限后立即停止再问模型');
  assert.equal(result.executions.length, 2);
});

test('调度请求失败时降级：保留已有结果，记录降级原因，不抛错', async () => {
  const unsupported = Object.assign(new Error('This model does not support tools'), { status: 400 });
  const result = await runTutorToolPhase({
    createCompletion: stubCompletion(
      { content: null, toolCalls: [toolCall('call-1', 'knowledge_search', { query: '卷积' })] },
      unsupported,
    ),
    executeTool: async () => ({ content: '知识检索结果', ok: true }),
    messages: [{ content: 'planner', role: 'system' }],
  });

  assert.equal(result.executions.length, 1);
  assert.match(result.context, /知识检索结果/);
  assert.equal(result.degradedReason, 'tool_calling_unsupported');
});

test('单个工具执行抛错只让该工具失败，不污染最终上下文', async () => {
  const result = await runTutorToolPhase({
    createCompletion: stubCompletion(
      { content: null, toolCalls: [toolCall('call-1', 'knowledge_search', { query: '卷积' })] },
      { content: '', toolCalls: [] },
    ),
    executeTool: async () => {
      throw Object.assign(new Error('db down'), { name: 'SqliteError' });
    },
    messages: [{ content: 'planner', role: 'system' }],
  });

  assert.equal(result.executions.length, 1);
  assert.equal(result.executions[0].ok, false);
  assert.equal(result.context, null, '失败的工具结果不注入正式回答');
  assert.equal(describeTutorToolPhaseError(new Error('boom')), 'tool_phase_error');
});

test('不支持工具调用的识别只覆盖客户端类错误', () => {
  assert.ok(isToolCallingUnsupportedError({ message: 'tools is not supported by this model', status: 400 }));
  assert.ok(isToolCallingUnsupportedError({ code: 'unsupported_value', message: 'function calling', status: 422 }));
  assert.ok(!isToolCallingUnsupportedError({ message: 'internal error', status: 500 }));
  assert.ok(!isToolCallingUnsupportedError({ message: 'rate limit reached', status: 429 }));
  assert.ok(!isToolCallingUnsupportedError(null));
});

test('调度提示词禁止输出讲解内容并声明工具只读', () => {
  const prompt = buildTutorToolPlannerPrompt({ currentStageTitle: '卷积基础', maxCalls: 3 });

  assert.match(prompt, /只输出工具调用/);
  assert.match(prompt, /只读/);
  assert.match(prompt, /最多调用 3 次/);
  assert.match(prompt, /卷积基础/);
  assert.match(buildTutorToolPlannerPrompt({ currentStageTitle: null }), /没有进行中的阶段计划/);
  assert.equal(formatTutorToolContext([]), null);
});

test('口语化跟进语跳过调度往返，实质问题仍然进入调度', () => {
  assert.equal(shouldRunTutorToolPhase([{ content: '继续', role: 'user' }]), false);
  assert.equal(shouldRunTutorToolPhase([{ content: '好的，谢谢', role: 'user' }]), true);
  assert.equal(shouldRunTutorToolPhase([{ content: '嗯嗯', role: 'user' }]), false);
  assert.equal(shouldRunTutorToolPhase([{ content: 'OK！', role: 'user' }]), false);
  assert.equal(shouldRunTutorToolPhase([{ content: '感受野怎么算？', role: 'user' }]), true);
  assert.equal(
    shouldRunTutorToolPhase([
      { content: '感受野怎么算？', role: 'user' },
      { content: '讲解……', role: 'assistant' },
      { content: '懂了', role: 'user' },
    ]),
    false,
    '只看最后一条学习者消息',
  );
  assert.equal(shouldRunTutorToolPhase([{ content: '讲解……', role: 'assistant' }]), false);
});

test('导学路由接入工具调用阶段，并把结果落到同一条 Agent 轨迹上', () => {
  const chatRoute = readProjectFile('src/app/api/chat/route.ts');
  const toolPhase = readProjectFile('src/lib/serverTutorToolPhase.ts');

  assert.match(chatRoute, /runChatTutorToolPhaseSafely/);
  assert.match(chatRoute, /workflowId: contextTool\.workflowId/);
  assert.match(chatRoute, /tutorToolPhase\.context/);
  assert.match(chatRoute, /toolPhaseDegradedReason: tutorToolPhase\.degradedReason/);

  // 工具执行必须走 runAgentTool，否则模型决策的调用不会出现在可追溯轨迹里。
  assert.match(toolPhase, /toolName: 'knowledge\.search'/);
  assert.match(toolPhase, /toolName: 'profile\.read'/);
  assert.match(toolPhase, /workflowId: input\.workflowId/);
  assert.match(toolPhase, /tool_choice: 'auto'/);
  assert.match(toolPhase, /AbortSignal\.timeout/);
  // 没有 Key、Demo 模式或显式关闭时必须退回确定性路径。
  assert.match(toolPhase, /TUTOR_TOOL_CALLING === 'off'/);
  assert.match(toolPhase, /DEMO_MODE === 'true'/);
  assert.match(toolPhase, /tool_phase_disabled/);
  assert.match(toolPhase, /tool_phase_skipped/);
});
