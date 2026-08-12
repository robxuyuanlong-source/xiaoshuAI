import type { ChatSessionListItem } from './chatSessions.ts';
import { getCurrentLearningPlanStage, type LearningPlan } from './learningPlan.ts';
import type { LearningMemory } from './learningMemory.ts';
import type { StudentExerciseMode } from './studentPractice.ts';
import {
  filterCompletedStudentReviewTopics,
  type StudentReviewItemStateMap,
} from './studentReview.ts';
import { buildStudentTutorLinks, type StudentTutorLinks } from './studentTutorCards.ts';
import { buildStudentTutorHref } from './studentTutorHref.ts';

export type StudentPracticeTutorLinks = StudentTutorLinks;

export function getStudentPracticeHighlightedWeakPoint(
  plan: LearningPlan | null,
  memory: LearningMemory,
  reviewItemStateMap: StudentReviewItemStateMap = {},
) {
  const currentStage = getCurrentLearningPlanStage(plan);
  return (
    filterCompletedStudentReviewTopics(
      currentStage?.latestProgressNote?.weakPoints ?? memory.weakPoints,
      reviewItemStateMap,
    )[0] ?? null
  );
}

function getRecoveryModeTopic(
  mode: Pick<StudentExerciseMode, 'title'>,
  highlightedWeakPoint: string | null,
) {
  if (mode.title.startsWith('补强：')) {
    const derivedTopic = mode.title.replace(/^补强：/, '').trim();
    if (derivedTopic) {
      return derivedTopic;
    }
  }

  return highlightedWeakPoint;
}

export function buildStudentPracticeTutorLinks(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentPracticeTutorLinks {
  const currentStage = getCurrentLearningPlanStage(plan);
  const highlightedWeakPoint = getStudentPracticeHighlightedWeakPoint(
    plan,
    memory,
    reviewItemStateMap,
  );
  const reviewTopic =
    currentStage?.objectives[0]?.title ?? memory.masteredConcepts[0] ?? null;

  return buildStudentTutorLinks({
    currentStage,
    preferredLaunchAction: highlightedWeakPoint
      ? 'weak-point'
      : currentStage
        ? 'current-stage'
        : reviewTopic
          ? 'review-goal'
          : 'diagnose',
    preferredReviewTopic: reviewTopic,
    preferredWeakPoint: highlightedWeakPoint,
    sessionSummaries: sessions,
  });
}

export function getStudentPracticeRecoveryTutorHref(
  mode: Pick<StudentExerciseMode, 'title'>,
  highlightedWeakPoint: string | null,
) {
  const topic = getRecoveryModeTopic(mode, highlightedWeakPoint);
  return topic
    ? buildStudentTutorHref({
        launch: 'weak-point',
        topic,
      })
    : buildStudentTutorHref({ launch: 'current-stage' });
}

export function getStudentPracticeExerciseTutorHref(
  mode: Pick<StudentExerciseMode, 'id'>,
  highlightedWeakPoint: string | null,
) {
  if (mode.id === 'weak-point' && highlightedWeakPoint) {
    return buildStudentTutorHref({
      launch: 'weak-point',
      topic: highlightedWeakPoint,
    });
  }

  if (mode.id === 'self-check') {
    return buildStudentTutorHref({ launch: 'diagnose' });
  }

  return buildStudentTutorHref({ launch: 'current-stage' });
}

function normalizeText(value: string | null | undefined) {
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().toLowerCase()
    : '';
}

export function findStudentPracticeModeByTopic(
  modes: StudentExerciseMode[],
  topic: string | null | undefined,
) {
  const normalizedTopic = normalizeText(topic);
  if (!normalizedTopic) {
    return null;
  }

  return (
    modes.find((mode) => normalizeText(mode.title).includes(normalizedTopic)) ??
    modes.find((mode) => normalizeText(mode.description).includes(normalizedTopic)) ??
    modes.find((mode) =>
      mode.drills.some((drill) => normalizeText(drill.prompt).includes(normalizedTopic)),
    ) ??
    null
  );
}

export function getStudentPracticePreferredRecoveryMode(
  modes: StudentExerciseMode[],
  highlightedWeakPoint: string | null,
  focusTopic?: string | null,
) {
  return (
    findStudentPracticeModeByTopic(modes, focusTopic) ??
    findStudentPracticeModeByTopic(modes, highlightedWeakPoint) ??
    modes[0] ??
    null
  );
}

export function getStudentPracticePreferredExerciseMode(
  modes: StudentExerciseMode[],
  highlightedWeakPoint: string | null,
  focusTopic?: string | null,
) {
  return (
    findStudentPracticeModeByTopic(modes, focusTopic) ??
    (highlightedWeakPoint
      ? modes.find((mode) => mode.id === 'weak-point') ?? null
      : null) ??
    modes[0] ??
    null
  );
}

export function getStudentPracticeModePriorityHint(options: {
  focus: 'assessment' | 'recovery' | 'daily' | null | undefined;
  highlightedWeakPoint?: string | null;
  matchedModeTitle?: string | null;
}) {
  if (options.focus) {
    return null;
  }

  if (options.highlightedWeakPoint && options.matchedModeTitle) {
    return `当前仍活跃的卡点是「${options.highlightedWeakPoint}」，已优先把「${options.matchedModeTitle}」排到最前面。`;
  }

  return null;
}

export function getStudentPracticeFocusNote(options: {
  focus: 'assessment' | 'recovery' | 'daily' | null | undefined;
  matchedModeTitle?: string | null;
  topic?: string | null;
}) {
  if (options.focus === 'assessment') {
    return '你是从复习安排里回到阶段测评的，建议先完成测评区，再看补强是否真正生效。';
  }

  if (options.focus === 'recovery') {
    if (options.matchedModeTitle) {
      return `已把「${options.matchedModeTitle}」排到最前面，建议先完成这组专项补强练习。`;
    }

    if (options.topic) {
      return `你是为「${options.topic}」来的，建议先完成最相关的专项补强练习。`;
    }

    return '建议先处理专项补强流，再回到测评或日常练习。';
  }

  if (options.focus === 'daily') {
    if (options.matchedModeTitle) {
      return `已把「${options.matchedModeTitle}」排到最前面，建议先完成这组日常练习。`;
    }

    if (options.topic) {
      return `你是为「${options.topic}」来的，建议先完成最相关的日常练习模式。`;
    }

    return '建议先按日常练习模式完成一轮基础巩固和自检。';
  }

  return null;
}
