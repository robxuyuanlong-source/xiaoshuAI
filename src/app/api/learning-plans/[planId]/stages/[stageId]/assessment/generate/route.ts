import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { createDemoAssessment } from '@/lib/demoAssessment';
import { IdempotencyConflictError, normalizeIdempotencyKey, runIdempotentOperation } from '@/lib/idempotency';
import { normalizeLearningPlanAssessmentDraft } from '@/lib/learningPlan';
import { consumeFeatureAccess } from '@/lib/licenseAccessStore';
import { createLicenseAccessResponse } from '@/lib/licenseApiResponse';
import {
  LEARNING_PLAN_ASSESSMENT_PROMPT,
  buildAssessmentGenerationUserPrompt,
} from '@/lib/learningPlanPrompts';
import { executeStructuredModel } from '@/lib/modelExecution';
import { readOpenAIChatCompletionConfig } from '@/lib/modelConfig';
import { assertOpenAIConfigured, getOpenAIClient } from '@/lib/openaiClient';
import { runAgentTool } from '@/lib/serverAgentWorkflowStore';
import {
  createStageAssessment,
  readCurrentLearningPlanStagePromptContext,
} from '@/lib/serverLearningPlanStore';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string; stageId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { planId, stageId } = await params;
    const planContext = await readCurrentLearningPlanStagePromptContext(user.id, planId, stageId);
    if (!planContext) return NextResponse.json({ error: '学习计划不存在。' }, { status: 404 });
    const { plan, stage } = planContext;
    const completionConfig = readOpenAIChatCompletionConfig();

    const operation = await runIdempotentOperation({
      idempotencyKey: normalizeIdempotencyKey(req.headers.get('Idempotency-Key')),
      operation: `assessment_generate:${stageId}`,
      payload: { planId, stageId, version: stage.latestAssessment?.version ?? 0 },
      userId: user.id,
      execute: async () => {
        await consumeFeatureAccess({
          feature: 'assessment_generate',
          metadata: { planId, route: req.nextUrl.pathname, stageId },
          model: completionConfig.model,
          user,
        });
        const tracked = await runAgentTool({
          execute: async () => {
            if (process.env.DEMO_MODE === 'true') return createDemoAssessment(stage);
            assertOpenAIConfigured();
            return executeStructuredModel({
              generate: async (repairInstruction) => {
                const completion = await getOpenAIClient().chat.completions.create({
                  ...completionConfig,
                  temperature: 0.4,
                  messages: [
                    { role: 'system', content: LEARNING_PLAN_ASSESSMENT_PROMPT },
                    { role: 'user', content: buildAssessmentGenerationUserPrompt(plan, stage) },
                    ...(repairInstruction ? [{ role: 'system' as const, content: repairInstruction }] : []),
                  ],
                });
                return completion.choices[0]?.message?.content ?? null;
              },
              normalize: normalizeLearningPlanAssessmentDraft,
            });
          },
          payload: { planId, stageId },
          step: 'assessing',
          toolName: 'assessment.create',
          userId: user.id,
          workflowType: 'learning_cycle',
        });
        const saved = await createStageAssessment(user.id, planId, stageId, tracked.result);
        return { ...saved, workflowId: tracked.workflowId };
      },
    });
    return NextResponse.json({ ...operation.result, cached: operation.cached });
  } catch (error) {
    const licenseResponse = createLicenseAccessResponse(error);
    if (licenseResponse) return licenseResponse;
    const message = error instanceof Error ? error.message : '阶段测评生成失败。';
    return NextResponse.json(
      { error: message },
      { status: error instanceof IdempotencyConflictError ? 409 : 500 },
    );
  }
}
