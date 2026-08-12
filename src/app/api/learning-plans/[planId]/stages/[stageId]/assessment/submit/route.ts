import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  LEARNING_PLAN_EVALUATION_PROMPT,
  buildAssessmentEvaluationUserPrompt,
} from '@/lib/learningPlanPrompts';
import { mergeLearningMemoryFromAssessment } from '@/lib/learningMemorySync';
import { applyAssessmentUncertaintyPolicy } from '@/lib/assessmentUncertainty';
import { createDemoEvaluation } from '@/lib/demoAssessment';
import { normalizeLearningPlanEvaluation } from '@/lib/learningPlan';
import { IdempotencyConflictError, normalizeIdempotencyKey, runIdempotentOperation } from '@/lib/idempotency';
import { executeStructuredModel } from '@/lib/modelExecution';
import { readOpenAIChatCompletionConfig } from '@/lib/modelConfig';
import { assertOpenAIConfigured, getOpenAIClient } from '@/lib/openaiClient';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
  writeServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import {
  readCurrentLearningPlanStageAssessmentPromptContext,
  submitStageAssessmentAttempt,
} from '@/lib/serverLearningPlanStore';
import { runAgentTool } from '@/lib/serverAgentWorkflowStore';

export const runtime = 'nodejs';

function normalizeAnswers(value: unknown) {
  if (!value || typeof value !== 'object') {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).flatMap(([key, answer]) => {
      if (typeof answer !== 'string') {
        return [];
      }

      const normalized = answer.replace(/\s+/g, ' ').trim();
      return normalized ? [[key, normalized]] : [];
    }),
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string; stageId: string }> },
) {
  const user = await getRequestUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      answers?: unknown;
      assessmentId?: unknown;
    };
    const answers = normalizeAnswers(body.answers);
    if (typeof body.assessmentId !== 'string' || !body.assessmentId.trim()) {
      return NextResponse.json({ error: '缺少测评编号。' }, { status: 400 });
    }
    const assessmentId = body.assessmentId;

    const { planId, stageId } = await params;
    const planContext = await readCurrentLearningPlanStageAssessmentPromptContext(
      user.id,
      planId,
      stageId,
      assessmentId,
    );
    if (!planContext) {
      return NextResponse.json({ error: '测评不存在或已过期。' }, { status: 404 });
    }
    const { assessment, plan, stage } = planContext;
    if (Object.keys(answers).length === 0) {
      return NextResponse.json({ error: '请至少完成一道题后再提交。' }, { status: 400 });
    }

    const completionConfig = readOpenAIChatCompletionConfig();
    const operation = await runIdempotentOperation({
      idempotencyKey: normalizeIdempotencyKey(req.headers.get('Idempotency-Key')),
      operation: `assessment_submit:${assessmentId}`,
      payload: answers,
      userId: user.id,
      execute: async () => {
        const graded = await runAgentTool({
          execute: async () => {
            if (process.env.DEMO_MODE === 'true') {
              return applyAssessmentUncertaintyPolicy(
                createDemoEvaluation(stage, assessment, answers),
                Object.keys(answers).length,
                assessment.questions.length,
              );
            }
            assertOpenAIConfigured();
            const evaluation = await executeStructuredModel({
              generate: async (repairInstruction) => {
                const completion = await getOpenAIClient().chat.completions.create({
                  ...completionConfig,
                  temperature: 0.1,
                  messages: [
                    { role: 'system', content: LEARNING_PLAN_EVALUATION_PROMPT },
                    { role: 'user', content: buildAssessmentEvaluationUserPrompt(plan, stage, assessment, answers) },
                    ...(repairInstruction
                      ? [{ role: 'system' as const, content: repairInstruction }]
                      : []),
                  ],
                });
                return completion.choices[0]?.message?.content ?? null;
              },
              normalize: (value) => normalizeLearningPlanEvaluation(value, stage.objectives),
            });
            return applyAssessmentUncertaintyPolicy(
              evaluation,
              Object.keys(answers).length,
              assessment.questions.length,
            );
          },
          payload: { answers, assessmentId },
          step: 'assessing',
          toolName: 'assessment.grade',
          userId: user.id,
          workflowType: 'learning_cycle',
        });
        const saved = await submitStageAssessmentAttempt(
          user.id,
          planId,
          stageId,
          assessmentId,
          answers,
          graded.result,
        );
        await runAgentTool({
          execute: async () => {
            const ownerKey = getUserMemoryOwnerKey(user.id);
            const currentMemory = await readServerLearningMemory(ownerKey);
            const nextMemory = mergeLearningMemoryFromAssessment(currentMemory, plan, stage, saved.attempt);
            await writeServerLearningMemory(ownerKey, nextMemory);
            return { weakPointCount: nextMemory.weakPoints.length };
          },
          payload: { attemptId: saved.attempt.id, result: saved.attempt.result },
          step: 'updating_memory',
          toolName: 'memory.update',
          userId: user.id,
          workflowId: graded.workflowId,
          workflowType: 'learning_cycle',
        });
        return { ...saved, workflowId: graded.workflowId };
      },
    });

    return NextResponse.json({ ...operation.result, cached: operation.cached });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error while submitting assessment.';

    return NextResponse.json(
      { error: message },
      { status: error instanceof IdempotencyConflictError ? 409 : 500 },
    );
  }
}
