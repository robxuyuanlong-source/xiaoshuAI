import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  LEARNING_PLAN_GENERATOR_PROMPT,
  buildLearningPlanGenerationUserPrompt,
} from '@/lib/learningPlanPrompts';
import { consumeFeatureAccess } from '@/lib/licenseAccessStore';
import { createLicenseAccessResponse } from '@/lib/licenseApiResponse';
import { normalizeLearningPlanGenerationInputForUser } from '@/lib/learningPlanGeneration';
import {
  formatLearningKnowledgeContext,
  searchLearningKnowledge,
  summarizeKnowledgeSearchTelemetry,
} from '@/lib/learningKnowledgeBase';
import { normalizeLearningPlanDraft } from '@/lib/learningPlan';
import { createDemoLearningPlan } from '@/lib/demoLearningPlan';
import { IdempotencyConflictError, normalizeIdempotencyKey, runIdempotentOperation } from '@/lib/idempotency';
import { executeStructuredModel } from '@/lib/modelExecution';
import { readOpenAIChatCompletionConfig } from '@/lib/modelConfig';
import { assertOpenAIConfigured, getOpenAIClient } from '@/lib/openaiClient';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import { runAgentTool } from '@/lib/serverAgentWorkflowStore';
import { createTelemetrySpan } from '@/lib/telemetry';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const validation = normalizeLearningPlanGenerationInputForUser(await req.json(), user);
    if (validation.error || !validation.input) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    const body = validation.input;

    const completionConfig = readOpenAIChatCompletionConfig();
    await consumeFeatureAccess({
      feature: 'plan_generate',
      metadata: { route: '/api/learning-plans/generate' },
      model: completionConfig.model,
      user,
    });

    const idempotent = await runIdempotentOperation({
      idempotencyKey: normalizeIdempotencyKey(req.headers.get('Idempotency-Key')),
      operation: 'learning_plan_generate',
      payload: body,
      userId: user.id,
      execute: async () => {
        const memory = await readServerLearningMemory(getUserMemoryOwnerKey(user.id));
        const knowledgeSpan = createTelemetrySpan('knowledge.search', {
          direction: user.learningDirection,
          invokedBy: 'plan_generate',
        });
        const knowledgeTool = await runAgentTool({
          execute: async () => searchLearningKnowledge({
            direction: user.learningDirection,
            goal: body.goal,
            knowledgePointTitle: body.knowledgePoint?.title,
          }),
          payload: {
            direction: user.learningDirection,
            knowledgePointId: body.knowledgePoint?.id ?? null,
          },
          step: 'planning',
          toolName: 'knowledge.search',
          userId: user.id,
          workflowType: 'learning_cycle',
        });
        // 命中率埋点：本地关键词检索没命中时会退回纯输入生成，必须能被统计到。
        knowledgeSpan.end(summarizeKnowledgeSearchTelemetry(knowledgeTool.result));
        const tracked = await runAgentTool({
          execute: async () => {
            if (process.env.DEMO_MODE === 'true') return createDemoLearningPlan(body);
            assertOpenAIConfigured();
            return executeStructuredModel({
              generate: async (repairInstruction) => {
                const completion = await getOpenAIClient().chat.completions.create({
                  ...completionConfig,
                  temperature: 0.4,
                  messages: [
                    { role: 'system', content: LEARNING_PLAN_GENERATOR_PROMPT },
                    {
                      role: 'user',
                      content: [
                        buildLearningPlanGenerationUserPrompt(body, memory),
                        formatLearningKnowledgeContext(knowledgeTool.result),
                      ].join('\n\n'),
                    },
                    ...(repairInstruction
                      ? [{ role: 'system' as const, content: repairInstruction }]
                      : []),
                  ],
                });
                return completion.choices[0]?.message?.content ?? null;
              },
              normalize: normalizeLearningPlanDraft,
            });
          },
          payload: body,
          step: 'planning',
          toolName: 'plan.generate',
          userId: user.id,
          workflowId: knowledgeTool.workflowId,
          workflowType: 'learning_cycle',
        });
        return { draft: tracked.result, workflowId: tracked.workflowId };
      },
    });

    return NextResponse.json({ ...idempotent.result, cached: idempotent.cached });
  } catch (error) {
    const licenseResponse = createLicenseAccessResponse(error);
    if (licenseResponse) {
      return licenseResponse;
    }

    const message =
      error instanceof Error ? error.message : 'Unknown error while generating learning plan.';
    const status = error instanceof IdempotencyConflictError ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
