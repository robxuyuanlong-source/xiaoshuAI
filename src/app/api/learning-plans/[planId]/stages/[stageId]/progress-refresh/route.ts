import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { IdempotencyConflictError, normalizeIdempotencyKey, runIdempotentOperation } from '@/lib/idempotency';
import { getRecentMessagesForMemory, type LearningMemorySourceMessage } from '@/lib/learningMemory';
import { mergeLearningMemoryFromProgressNote } from '@/lib/learningMemorySync';
import { normalizeLearningPlanProgressNote } from '@/lib/learningPlan';
import {
  LEARNING_PLAN_PROGRESS_PROMPT,
  buildLearningPlanProgressUserPrompt,
} from '@/lib/learningPlanPrompts';
import { readOpenAIChatCompletionConfig } from '@/lib/modelConfig';
import { assertOpenAIConfigured, getOpenAIClient } from '@/lib/openaiClient';
import { executeStructuredModel } from '@/lib/modelExecution';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
  writeServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import {
  readCurrentLearningPlanStagePromptContext,
  saveStageProgressNote,
} from '@/lib/serverLearningPlanStore';
import { createTelemetrySpan } from '@/lib/telemetry';
import { runAgentTool } from '@/lib/serverAgentWorkflowStore';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string; stageId: string }> },
) {
  const span = createTelemetrySpan('api.learningPlan.progressRefresh.post');

  const user = await getRequestUser(req);
  if (!user) {
    span.end({ status: 401 });
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      messages?: LearningMemorySourceMessage[];
    };
    const recentMessages = getRecentMessagesForMemory(body.messages ?? []);
    if (recentMessages.length === 0) {
      span.end({
        messageCount: 0,
        status: 400,
        userId: user.id,
      });
      return NextResponse.json({ error: '缺少可用于分析的最近对话。' }, { status: 400 });
    }

    const { planId, stageId } = await params;
    const planContext = await readCurrentLearningPlanStagePromptContext(
      user.id,
      planId,
      stageId,
    );
    if (!planContext) {
      span.end({
        messageCount: recentMessages.length,
        planId,
        stageId,
        status: 404,
        userId: user.id,
      });
      return NextResponse.json({ error: '学习计划不存在。' }, { status: 404 });
    }
    const { plan, stage } = planContext;

    const completionConfig = readOpenAIChatCompletionConfig();
    const operation = await runIdempotentOperation({
      idempotencyKey: normalizeIdempotencyKey(req.headers.get('Idempotency-Key')),
      operation: `progress_refresh:${stageId}`,
      payload: recentMessages,
      userId: user.id,
      execute: async () => {
        const analyzed = await runAgentTool({
          execute: async () => {
            if (process.env.DEMO_MODE === 'true') {
              return normalizeLearningPlanProgressNote({
                summary: `已围绕“${stage.title}”完成一轮演示导学。`,
                evidence: ['学习者已提交本轮问题或自检回应'],
                weakPoints: ['仍需通过阶段测评确认能否独立迁移'],
                recommendedNextActions: ['完成一组针对性练习', '生成并提交阶段测评'],
              });
            }
            assertOpenAIConfigured();
            return executeStructuredModel({
              generate: async (repairInstruction) => {
                const completion = await getOpenAIClient().chat.completions.create({
                  ...completionConfig,
                  temperature: 0.2,
                  messages: [
                    { role: 'system', content: LEARNING_PLAN_PROGRESS_PROMPT },
                    { role: 'user', content: buildLearningPlanProgressUserPrompt(plan, stage, recentMessages) },
                    ...(repairInstruction ? [{ role: 'system' as const, content: repairInstruction }] : []),
                  ],
                });
                return completion.choices[0]?.message?.content ?? null;
              },
              normalize: normalizeLearningPlanProgressNote,
            });
          },
          payload: { messageCount: recentMessages.length, planId, stageId },
          step: 'teaching',
          toolName: 'tutor.teach',
          userId: user.id,
          workflowType: 'learning_cycle',
        });
        if (!analyzed.result) throw new Error('阶段进度结构不合法。');
        const saved = await saveStageProgressNote(user.id, planId, stageId, analyzed.result);
        await runAgentTool({
          execute: async () => {
            const ownerKey = getUserMemoryOwnerKey(user.id);
            const currentMemory = await readServerLearningMemory(ownerKey);
            await writeServerLearningMemory(
              ownerKey,
              mergeLearningMemoryFromProgressNote(currentMemory, saved.plan, saved.note),
            );
            return { noteId: saved.note.id, weakPointCount: saved.note.weakPoints.length };
          },
          payload: { noteId: saved.note.id },
          step: 'updating_memory',
          toolName: 'memory.update',
          userId: user.id,
          workflowId: analyzed.workflowId,
          workflowType: 'learning_cycle',
        });
        return { ...saved, workflowId: analyzed.workflowId };
      },
    });
    span.end({
      messageCount: recentMessages.length,
      planId,
      stageId,
      status: 200,
      userId: user.id,
    });

    return NextResponse.json({ ...operation.result, cached: operation.cached });
  } catch (error) {
    span.fail(error);
    const message =
      error instanceof Error ? error.message : 'Unknown error while refreshing stage progress.';

    return NextResponse.json(
      { error: message },
      { status: error instanceof IdempotencyConflictError ? 409 : 500 },
    );
  }
}
