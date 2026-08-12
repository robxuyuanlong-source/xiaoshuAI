import type {
  LearningPlan,
  LearningPlanAttempt,
  LearningPlanProgressNote,
  LearningPlanStage,
} from './learningPlan.ts';
import { normalizeLearningMemory, type LearningMemory } from './learningMemory.ts';

function normalizeTopic(value: string | null | undefined) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized || null;
}

function normalizeTopicKey(value: string | null | undefined) {
  const normalized = normalizeTopic(value);
  return normalized ? normalized.toLowerCase() : null;
}

function mergeTopics(existing: string[], additions: string[]) {
  const seenKeys = new Set(
    existing
      .map((item) => normalizeTopicKey(item))
      .filter((item): item is string => typeof item === 'string'),
  );
  const mergedAdditions: string[] = [];

  for (const item of additions) {
    const normalized = normalizeTopic(item);
    const key = normalizeTopicKey(item);
    if (!normalized || !key || seenKeys.has(key)) {
      continue;
    }

    seenKeys.add(key);
    mergedAdditions.push(normalized);
  }

  return [...mergedAdditions, ...existing];
}

function removeTopics(existing: string[], removals: string[]) {
  const removalKeys = new Set(
    removals
      .map((item) => normalizeTopicKey(item))
      .filter((item): item is string => typeof item === 'string'),
  );

  if (removalKeys.size === 0) {
    return existing;
  }

  return existing.filter((item) => {
    const key = normalizeTopicKey(item);
    return !key || !removalKeys.has(key);
  });
}

function mergeLearningMemoryTopics(
  memory: LearningMemory,
  {
    masteredConcepts = [],
    recentGoals = [],
    resolvedWeakPoints = [],
    weakPoints = [],
  }: {
    masteredConcepts?: string[];
    recentGoals?: string[];
    resolvedWeakPoints?: string[];
    weakPoints?: string[];
  },
) {
  const nextMasteredConcepts = mergeTopics(
    removeTopics(memory.masteredConcepts, weakPoints),
    masteredConcepts,
  );
  const nextWeakPoints = mergeTopics(
    removeTopics(memory.weakPoints, [...masteredConcepts, ...resolvedWeakPoints]),
    weakPoints,
  );

  return normalizeLearningMemory({
    ...memory,
    masteredConcepts: nextMasteredConcepts,
    recentGoals: mergeTopics(memory.recentGoals, recentGoals),
    weakPoints: nextWeakPoints,
  });
}

function getAttemptGapTopics(attempt: LearningPlanAttempt) {
  return attempt.evaluation.objectives.flatMap((objective) => objective.gaps);
}

function getPassedObjectiveTitles(stage: LearningPlanStage, attempt: LearningPlanAttempt) {
  const passedTitles = attempt.evaluation.objectives
    .filter((objective) => objective.status === 'pass')
    .map((objective) => objective.title);

  if (passedTitles.length > 0) {
    return passedTitles;
  }

  if (attempt.result !== 'pass') {
    return [];
  }

  return stage.objectives
    .filter((objective) => objective.required)
    .map((objective) => objective.title);
}

export function mergeLearningMemoryFromStageAdvance(
  memory: LearningMemory,
  plan: LearningPlan,
  stage: LearningPlanStage,
) {
  return mergeLearningMemoryTopics(memory, {
    masteredConcepts: stage.objectives
      .filter((objective) => objective.required)
      .map((objective) => objective.title),
    recentGoals: [plan.goal],
    resolvedWeakPoints: stage.latestProgressNote?.weakPoints ?? [],
  });
}

export function mergeLearningMemoryFromProgressNote(
  memory: LearningMemory,
  plan: LearningPlan,
  note: LearningPlanProgressNote,
) {
  return mergeLearningMemoryTopics(memory, {
    recentGoals: [plan.goal],
    weakPoints: note.weakPoints,
  });
}

export function mergeLearningMemoryFromAssessment(
  memory: LearningMemory,
  plan: LearningPlan,
  stage: LearningPlanStage,
  attempt: LearningPlanAttempt,
) {
  if (attempt.result === 'pass') {
    return mergeLearningMemoryTopics(memory, {
      masteredConcepts: getPassedObjectiveTitles(stage, attempt),
      recentGoals: [plan.goal],
      resolvedWeakPoints: [
        ...(stage.latestProgressNote?.weakPoints ?? []),
        ...getAttemptGapTopics(attempt),
      ],
    });
  }

  return mergeLearningMemoryTopics(memory, {
    recentGoals: [plan.goal],
    weakPoints: getAttemptGapTopics(attempt),
  });
}

export function mergeLearningMemoryFromPracticeCompletion(
  memory: LearningMemory,
  plan: LearningPlan | null,
  {
    completedWeakPoints = [],
    reopenedWeakPoints = [],
  }: {
    completedWeakPoints?: string[];
    reopenedWeakPoints?: string[];
  },
) {
  return mergeLearningMemoryTopics(memory, {
    recentGoals: plan?.goal ? [plan.goal] : [],
    resolvedWeakPoints: completedWeakPoints,
    weakPoints: reopenedWeakPoints,
  });
}
