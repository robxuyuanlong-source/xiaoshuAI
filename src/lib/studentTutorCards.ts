import type { ChatSessionListItem } from './chatSessions.ts';
import type { LearningPlanStage } from './learningPlan.ts';
import {
  findStudentTutorRelevantSession,
  getStudentTutorRecommendedActions,
  getStudentTutorWeakPoints,
  hasLearningPlanStageContext,
  type StudentTutorLaunchAction,
} from './studentTutor.ts';
import { buildStudentTutorHref } from './studentTutorHref.ts';

export interface StudentTutorActionCard {
  description: string;
  href: string;
  id: string;
  title: string;
}

export interface StudentTutorRelatedSessionCard {
  badge: string;
  href: string;
  id: string;
  preview: string;
  title: string;
  updatedAt: number;
}

export interface StudentTutorLinks {
  actionCards: StudentTutorActionCard[];
  relatedSessions: StudentTutorRelatedSessionCard[];
}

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

function getResumeSession(
  sessionSummaries: ChatSessionListItem[],
  excludedSessionId?: string | null,
) {
  return sessionSummaries.find((session) => session.id !== excludedSessionId) ?? null;
}

export function buildStudentTutorActionCards(
  stage: LearningPlanStage | null,
  sessionSummaries: ChatSessionListItem[],
  options?: {
    excludedSessionId?: string | null;
    preferredReviewTopic?: string | null;
    preferredWeakPoint?: string | null;
  },
) {
  const weakPoints = getStudentTutorWeakPoints(stage);
  const recommendedActions = getStudentTutorRecommendedActions(stage);
  const resumeSession = getResumeSession(sessionSummaries, options?.excludedSessionId);
  const stageSession = stage
    ? findStudentTutorRelevantSession(sessionSummaries, {
        currentStage: stage,
        launchAction: 'current-stage',
        topic: null,
      })
    : null;
  const hasPreferredWeakPoint =
    !!options && Object.hasOwn(options, 'preferredWeakPoint');
  const hasPreferredReviewTopic =
    !!options && Object.hasOwn(options, 'preferredReviewTopic');
  const highlightedWeakPoint =
    hasPreferredWeakPoint
      ? typeof options?.preferredWeakPoint === 'string' && options.preferredWeakPoint.trim()
        ? options.preferredWeakPoint.trim()
        : null
      : weakPoints[0] ??
        (typeof options?.preferredWeakPoint === 'string' && options.preferredWeakPoint.trim()
          ? options.preferredWeakPoint.trim()
          : null);
  const cards: StudentTutorActionCard[] = [];

  if (stage) {
    cards.push({
      description:
        recommendedActions[0] ??
        stage.studyActions[0] ??
        '围绕当前阶段目标继续做小步导学、解释和自检。',
      href: stageSession
        ? buildStudentTutorHref({ sessionId: stageSession.id })
        : buildStudentTutorHref({ launch: 'current-stage' }),
      id: 'current-stage',
      title:
        stage.status === 'in_progress' || stageSession
          ? '继续当前阶段'
          : '开始当前阶段',
    });
  } else {
    cards.push({
      description: '先用 3 个由浅入深的小问题判断当前最适合从哪里开始。',
      href: buildStudentTutorHref({ launch: 'diagnose' }),
      id: 'diagnose',
      title: '做一次起点诊断',
    });
  }

  if (highlightedWeakPoint) {
    cards.push({
      description: `围绕「${highlightedWeakPoint}」先补一个最小例子，再做一次小自检。`,
      href: buildStudentTutorHref({
        launch: 'weak-point',
        topic: highlightedWeakPoint,
      }),
      id: 'weak-point',
      title: `专项补强：${highlightedWeakPoint}`,
    });
  }

  const firstObjective = hasPreferredReviewTopic
    ? typeof options?.preferredReviewTopic === 'string' && options.preferredReviewTopic.trim()
      ? options.preferredReviewTopic.trim()
      : null
    : stage?.objectives[0]?.title ??
      (typeof options?.preferredReviewTopic === 'string' && options.preferredReviewTopic.trim()
        ? options.preferredReviewTopic.trim()
        : null);
  if (firstObjective) {
    cards.push({
      description: '把当前最核心目标换成直觉解释、一个小例子和一个变式检查题再复盘一次。',
      href: buildStudentTutorHref({
        launch: 'review-goal',
        topic: firstObjective,
      }),
      id: 'review-goal',
      title: `复盘目标：${firstObjective}`,
    });
  }

  if (resumeSession) {
    cards.push({
      description: `继续最近一次学习记录：「${resumeSession.title}」。`,
      href: buildStudentTutorHref({ sessionId: resumeSession.id }),
      id: 'resume-last-session',
      title: '恢复最近记录',
    });
  }

  return cards.slice(0, 4);
}

function createSignalEntries(
  stage: LearningPlanStage | null,
  launchAction: StudentTutorLaunchAction | null,
  topic?: string | null,
) {
  const weakPoints = getStudentTutorWeakPoints(stage).slice(0, 2);
  const objectiveTitles = stage?.objectives.map((objective) => objective.title).slice(0, 2) ?? [];

  return [
    ...(launchAction === 'diagnose'
      ? [
          { badge: '诊断记录', score: 8, text: '起点诊断' },
          { badge: '诊断记录', score: 7, text: '诊断' },
        ]
      : []),
    ...(launchAction === 'weak-point' && topic
      ? [{ badge: '当前卡点', score: 8, text: topic }]
      : []),
    ...(launchAction === 'review-goal' && topic
      ? [{ badge: '复盘目标', score: 8, text: topic }]
      : []),
    ...weakPoints.map((point) => ({
      badge: '当前卡点',
      score: 7,
      text: point,
    })),
    ...objectiveTitles.map((title) => ({
      badge: '阶段目标',
      score: 6,
      text: title,
    })),
  ].filter(
    (
      signal,
    ): signal is {
      badge: string;
      score: number;
      text: string;
    } => !!signal.text,
  );
}

export function buildStudentTutorRelatedSessionCards(
  sessionSummaries: ChatSessionListItem[],
  options: {
    currentStage: LearningPlanStage | null;
    excludedSessionId?: string | null;
    launchAction: StudentTutorLaunchAction | null;
    topic?: string | null;
  },
) {
  const signals = createSignalEntries(
    options.currentStage,
    options.launchAction,
    options.topic,
  );
  const rankedSessions = sessionSummaries
    .filter((session) => session.id !== options.excludedSessionId)
    .map((session) => {
      let bestBadge = '最近记录';
      let bestScore = 0;

      if (hasLearningPlanStageContext(session, options.currentStage)) {
        bestBadge = '当前阶段';
        bestScore = 10;
      }

      for (const signal of signals) {
        if (includesNormalizedText(session, signal.text) && signal.score > bestScore) {
          bestBadge = signal.badge;
          bestScore = signal.score;
        }
      }

      return {
        badge: bestBadge,
        score: bestScore,
        session,
      };
    })
    .sort((left, right) => {
      if (left.score !== right.score) {
        return right.score - left.score;
      }

      return right.session.updatedAt - left.session.updatedAt;
    });

  return rankedSessions.slice(0, 4).map(({ badge, session }) => ({
    badge,
    href: buildStudentTutorHref({ sessionId: session.id }),
    id: session.id,
    preview: session.preview,
    title: session.title,
    updatedAt: session.updatedAt,
  })) satisfies StudentTutorRelatedSessionCard[];
}

export function buildStudentTutorLinks(options: {
  currentStage: LearningPlanStage | null;
  excludedSessionId?: string | null;
  preferredLaunchAction?: StudentTutorLaunchAction | null;
  preferredReviewTopic?: string | null;
  preferredWeakPoint?: string | null;
  sessionSummaries: ChatSessionListItem[];
}): StudentTutorLinks {
  const launchAction =
    options.preferredLaunchAction ??
    (options.preferredWeakPoint
      ? 'weak-point'
      : options.currentStage
        ? 'current-stage'
        : options.preferredReviewTopic
          ? 'review-goal'
          : 'diagnose');
  const topic =
    launchAction === 'weak-point'
      ? options.preferredWeakPoint
      : launchAction === 'review-goal'
        ? options.preferredReviewTopic
        : null;

  return {
    actionCards: buildStudentTutorActionCards(
      options.currentStage,
      options.sessionSummaries,
      {
        excludedSessionId: options.excludedSessionId,
        preferredReviewTopic: options.preferredReviewTopic,
        preferredWeakPoint: options.preferredWeakPoint,
      },
    ),
    relatedSessions: buildStudentTutorRelatedSessionCards(options.sessionSummaries, {
      currentStage: options.currentStage,
      excludedSessionId: options.excludedSessionId,
      launchAction,
      topic,
    }),
  };
}
