import type { ChatSessionListItem } from './chatSessions.ts';
import type { LearningPlan, LearningPlanStage } from './learningPlan.ts';

export type StudentTutorLaunchAction =
  | 'current-stage'
  | 'diagnose'
  | 'review-goal'
  | 'weak-point';

function normalizeText(value: string | null | undefined) {
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().toLowerCase()
    : '';
}

function includesNormalizedText(
  session: ChatSessionListItem,
  text: string | null | undefined,
) {
  const normalizedNeedle = normalizeText(text);
  if (!normalizedNeedle) {
    return false;
  }

  const title = normalizeText(session.title);
  const preview = normalizeText(session.preview);
  const routingText = normalizeText(session.routingText);
  return (
    title.includes(normalizedNeedle) ||
    preview.includes(normalizedNeedle) ||
    routingText.includes(normalizedNeedle)
  );
}

export function hasLearningPlanStageContext(
  session: ChatSessionListItem,
  stage: LearningPlanStage | null | undefined,
) {
  if (!stage) {
    return false;
  }

  const routingText = normalizeText(session.routingText);
  return (
    routingText.includes(normalizeText(`learning-plan-id:${stage.planId}`)) &&
    routingText.includes(normalizeText(`learning-stage-id:${stage.id}`))
  );
}

export function findStudentTutorRelevantSession(
  sessionSummaries: ChatSessionListItem[],
  options: {
    currentStage: LearningPlanStage | null;
    launchAction: StudentTutorLaunchAction | null;
    topic?: string | null;
  },
) {
  if (sessionSummaries.length === 0 || !options.launchAction) {
    return null;
  }

  if (options.launchAction === 'current-stage' && options.currentStage) {
    return (
      sessionSummaries.find((session) =>
        hasLearningPlanStageContext(session, options.currentStage),
      ) ?? null
    );
  }

  if (options.launchAction === 'diagnose') {
    return (
      sessionSummaries.find((session) => includesNormalizedText(session, '起点诊断')) ??
      sessionSummaries.find((session) => includesNormalizedText(session, '诊断')) ??
      null
    );
  }

  if (options.launchAction === 'weak-point') {
    return (
      sessionSummaries.find((session) => includesNormalizedText(session, options.topic)) ??
      sessionSummaries.find((session) => includesNormalizedText(session, '专项补强')) ??
      null
    );
  }

  return (
    sessionSummaries.find((session) => includesNormalizedText(session, options.topic)) ??
    sessionSummaries.find((session) => includesNormalizedText(session, '复盘目标')) ??
    null
  );
}

export function findStudentTutorRestoredSession(
  sessionSummaries: ChatSessionListItem[],
  options: {
    currentStage: LearningPlanStage | null;
    launchAction: StudentTutorLaunchAction | null;
    requestedSessionId?: string | null;
    topic?: string | null;
  },
) {
  const requestedSessionId = options.requestedSessionId?.trim();
  if (requestedSessionId) {
    return (
      sessionSummaries.find((session) => session.id === requestedSessionId) ??
      null
    );
  }

  return findStudentTutorRelevantSession(sessionSummaries, {
    currentStage: options.currentStage,
    launchAction: options.launchAction,
    topic: options.topic,
  });
}

function uniqueNonEmpty(values: string[]) {
  const result: string[] = [];

  for (const value of values) {
    const normalized = value.trim();
    if (!normalized || result.includes(normalized)) {
      continue;
    }

    result.push(normalized);
  }

  return result;
}

export function getStudentTutorStageBadge(
  plan: LearningPlan | null,
  stage: LearningPlanStage | null,
) {
  if (!plan || !stage) {
    return '未开始';
  }

  if (plan.status === 'completed') {
    return '已完成';
  }

  switch (stage.status) {
    case 'passed':
      return '已通过';
    case 'in_progress':
      return '学习中';
    case 'available':
      return '待开始';
    default:
      return '未解锁';
  }
}

export function getStudentTutorWeakPoints(stage: LearningPlanStage | null) {
  if (!stage) {
    return [];
  }

  if (stage.latestProgressNote?.weakPoints.length) {
    return uniqueNonEmpty(stage.latestProgressNote.weakPoints).slice(0, 4);
  }

  if (stage.latestAttempt?.evaluation.objectives.length) {
    return uniqueNonEmpty(
      stage.latestAttempt.evaluation.objectives.flatMap((objective) => objective.gaps),
    ).slice(0, 4);
  }

  return [];
}

export function getStudentTutorRecommendedActions(stage: LearningPlanStage | null) {
  if (!stage) {
    return [];
  }

  if (stage.latestAttempt?.evaluation.nextActions.length) {
    return uniqueNonEmpty(stage.latestAttempt.evaluation.nextActions).slice(0, 3);
  }

  if (stage.latestProgressNote?.recommendedNextActions.length) {
    return uniqueNonEmpty(stage.latestProgressNote.recommendedNextActions).slice(0, 3);
  }

  return uniqueNonEmpty(stage.studyActions).slice(0, 3);
}
