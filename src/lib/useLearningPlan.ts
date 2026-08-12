'use client';

import { useEffect, useState } from 'react';
import type {
  LearningPlan,
  LearningPlanAssessment,
  LearningPlanAttempt,
  LearningPlanDraft,
  LearningPlanProgressNote,
} from './learningPlan';
import type { LearningPlanGenerationInput } from './learningPlanPrompts';
import type { LongTaskKind } from './longTaskProgress';

interface LearningPlanApiPayload {
  assessment?: LearningPlanAssessment;
  attempt?: LearningPlanAttempt;
  draft?: LearningPlanDraft;
  error?: string;
  message?: string;
  note?: LearningPlanProgressNote;
  plan?: LearningPlan | null;
}

async function parsePayload(response: Response) {
  const payload = (await response.json()) as LearningPlanApiPayload;
  if (!response.ok) {
    throw new Error(payload.message || payload.error || '学习计划请求失败。');
  }

  return payload;
}

interface PlanBusyState {
  startedAt: number;
  task: LongTaskKind;
}

export function useLearningPlan() {
  const [currentPlan, setCurrentPlan] = useState<LearningPlan | null>(null);
  // 只记「在做哪件事、从什么时候开始」，等待期的措辞交给 longTaskProgress 统一决定。
  const [planBusy, setPlanBusy] = useState<PlanBusyState | null>(null);
  const [isPlanReady, setIsPlanReady] = useState(false);
  const isPlanBusy = planBusy !== null;

  async function refreshCurrentPlan() {
    const response = await fetch('/api/learning-plans', {
      method: 'GET',
    });
    const payload = await parsePayload(response);
    setCurrentPlan(payload.plan ?? null);
    return payload.plan ?? null;
  }

  useEffect(() => {
    let disposed = false;

    async function loadCurrentPlan() {
      try {
        const response = await fetch('/api/learning-plans', {
          method: 'GET',
        });
        const payload = await parsePayload(response);
        if (!disposed) {
          setCurrentPlan(payload.plan ?? null);
        }
      } catch {
        if (!disposed) {
          setCurrentPlan(null);
        }
      } finally {
        if (!disposed) {
          setIsPlanReady(true);
        }
      }
    }

    void loadCurrentPlan();

    return () => {
      disposed = true;
    };
  }, []);

  async function withBusyState<T>(task: LongTaskKind, run: () => Promise<T>) {
    setPlanBusy({ startedAt: Date.now(), task });

    try {
      return await run();
    } finally {
      setPlanBusy(null);
    }
  }

  async function generatePlan(input: LearningPlanGenerationInput) {
    return withBusyState('plan_generate', async () => {
      const response = await fetch('/api/learning-plans/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify(input),
      });
      const payload = await parsePayload(response);
      if (!payload.draft) {
        throw new Error('AI 没有返回可保存的学习计划草案。');
      }

      return payload.draft;
    });
  }

  async function savePlan(draft: LearningPlanDraft) {
    return withBusyState('plan_write', async () => {
      const response = await fetch('/api/learning-plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({
          activate: true,
          draft,
        }),
      });
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      return payload.plan ?? null;
    });
  }

  async function deletePlan(planId: string) {
    return withBusyState('plan_write', async () => {
      const response = await fetch(`/api/learning-plans/${encodeURIComponent(planId)}`, {
        method: 'DELETE',
      });
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      return payload.plan ?? null;
    });
  }

  async function startStage(planId: string, stageId: string) {
    return withBusyState('plan_write', async () => {
      const response = await fetch(
        `/api/learning-plans/${planId}/stages/${stageId}/start`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': crypto.randomUUID() },
        },
      );
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      return payload.plan ?? null;
    });
  }

  async function generateAssessment(planId: string, stageId: string) {
    return withBusyState('assessment_generate', async () => {
      const response = await fetch(
        `/api/learning-plans/${planId}/stages/${stageId}/assessment/generate`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': crypto.randomUUID() },
        },
      );
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      if (!payload.assessment) {
        throw new Error('阶段测评生成失败。');
      }

      return payload.assessment;
    });
  }

  async function submitAssessment(
    planId: string,
    stageId: string,
    assessmentId: string,
    answers: Record<string, string>,
  ) {
    return withBusyState('assessment_grade', async () => {
      const response = await fetch(
        `/api/learning-plans/${planId}/stages/${stageId}/assessment/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': crypto.randomUUID(),
          },
          body: JSON.stringify({
            answers,
            assessmentId,
          }),
        },
      );
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      if (!payload.attempt) {
        throw new Error('阶段测评提交失败。');
      }

      return payload.attempt;
    });
  }

  async function advanceStage(planId: string, stageId: string) {
    return withBusyState('plan_write', async () => {
      const response = await fetch(
        `/api/learning-plans/${planId}/stages/${stageId}/advance`,
        {
          method: 'POST',
        },
      );
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      return payload.plan ?? null;
    });
  }

  async function refreshStageProgress(
    planId: string,
    stageId: string,
    messages: Array<{ content: string; role: 'user' | 'assistant' }>,
  ) {
    return withBusyState('progress_refresh', async () => {
      const response = await fetch(
        `/api/learning-plans/${planId}/stages/${stageId}/progress-refresh`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': crypto.randomUUID(),
          },
          body: JSON.stringify({ messages }),
        },
      );
      const payload = await parsePayload(response);
      setCurrentPlan(payload.plan ?? null);

      return payload.note ?? null;
    });
  }

  return {
    advanceStage,
    currentPlan,
    deletePlan,
    generateAssessment,
    generatePlan,
    isPlanBusy,
    isPlanReady,
    planBusyStartedAt: planBusy?.startedAt ?? null,
    planBusyTask: planBusy?.task ?? null,
    refreshCurrentPlan,
    refreshStageProgress,
    savePlan,
    startStage,
    submitAssessment,
  };
}
