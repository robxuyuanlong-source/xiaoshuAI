import type { LearningPlan } from './learningPlan.ts';
import type { LearningMemory } from './learningMemory.ts';
import {
  buildStudentExerciseModes,
  buildStudentRecoveryModes,
  type StudentExerciseMode,
} from './studentPractice.ts';
import { normalizeStudentExerciseWorkspaceState } from './studentPracticeWorkspace.ts';

const PRACTICE_SYNC_METADATA_KEY = '__practiceSync';

type CompletedModeTopicMap = Record<string, string[]>;

function normalizeTopic(value: string | null | undefined) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized || null;
}

function collectUniqueTopics(values: string[]) {
  const topics: string[] = [];
  const seen = new Set<string>();

  for (const value of values) {
    const normalized = normalizeTopic(value);
    const key = normalized?.toLowerCase();
    if (!normalized || !key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    topics.push(normalized);
  }

  return topics;
}

function extractTopicsFromText(value: string) {
  const quotedTopics = [...value.matchAll(/「([^」]+)」/g)]
    .map((match) => normalizeTopic(match[1]))
    .filter((item): item is string => typeof item === 'string');

  if (quotedTopics.length > 0) {
    return quotedTopics;
  }

  const titleTopic = value.includes('：') ? value.split('：').slice(1).join('：') : null;
  return titleTopic ? [titleTopic] : [];
}

function extractTopicsFromMode(mode: StudentExerciseMode) {
  const drillTopics = collectUniqueTopics(
    mode.drills.flatMap((drill) => extractTopicsFromText(drill.prompt)),
  );

  if (drillTopics.length > 0) {
    return drillTopics;
  }

  return collectUniqueTopics(extractTopicsFromText(mode.title));
}

function getRelevantModes(
  storageKeySuffix: string,
  plan: LearningPlan | null,
  memory: LearningMemory,
) {
  if (storageKeySuffix === 'recovery') {
    return buildStudentRecoveryModes(plan, memory, {});
  }

  if (storageKeySuffix === 'modes') {
    return buildStudentExerciseModes(plan, memory, {}).filter(
      (mode) => mode.id === 'weak-point',
    );
  }

  return [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function readStoredCompletedModeTopics(state: unknown): CompletedModeTopicMap {
  if (!isRecord(state)) {
    return {};
  }

  const syncMetadata = state[PRACTICE_SYNC_METADATA_KEY];
  if (!isRecord(syncMetadata) || !isRecord(syncMetadata.completedModeTopics)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(syncMetadata.completedModeTopics).flatMap(([modeId, topics]) => {
      const normalizedTopics = Array.isArray(topics)
        ? collectUniqueTopics(topics.filter((item): item is string => typeof item === 'string'))
        : [];

      return normalizedTopics.length > 0 ? [[modeId, normalizedTopics]] : [];
    }),
  );
}

function buildCompletedModeTopicMap({
  memory,
  plan,
  state,
  storageKeySuffix,
  storedCompletedModeTopics,
}: {
  memory: LearningMemory;
  plan: LearningPlan | null;
  state: unknown;
  storageKeySuffix: string;
  storedCompletedModeTopics: CompletedModeTopicMap;
}) {
  const modes = getRelevantModes(storageKeySuffix, plan, memory);
  if (modes.length === 0) {
    return {};
  }

  const workspaceState = normalizeStudentExerciseWorkspaceState(state, modes);

  return Object.fromEntries(
    modes.flatMap((mode) => {
      const modeRecord = workspaceState.modes[mode.id];
      const isCompleted = mode.drills.every(
        (drill) => modeRecord?.drills[drill.id]?.completed === true,
      );

      if (!isCompleted) {
        return [];
      }

      const derivedTopics = extractTopicsFromMode(mode);
      const topics =
        derivedTopics.length > 0 ? derivedTopics : storedCompletedModeTopics[mode.id] ?? [];

      return topics.length > 0 ? [[mode.id, topics]] : [];
    }),
  );
}

function flattenCompletedModeTopicMap(completedModeTopics: CompletedModeTopicMap) {
  return collectUniqueTopics(Object.values(completedModeTopics).flat());
}

function diffTopics(fromTopics: string[], toTopics: string[]) {
  const toKeys = new Set(toTopics.map((topic) => topic.toLowerCase()));
  return fromTopics.filter((topic) => !toKeys.has(topic.toLowerCase()));
}

function attachPracticeSyncMetadata(
  state: unknown,
  completedModeTopics: CompletedModeTopicMap,
) {
  if (!isRecord(state)) {
    return state;
  }

  return {
    ...state,
    [PRACTICE_SYNC_METADATA_KEY]: {
      completedModeTopics,
    },
  };
}

export function getCompletedStudentPracticeTopics({
  memory,
  plan,
  state,
  storageKeySuffix,
}: {
  memory: LearningMemory;
  plan: LearningPlan | null;
  state: unknown;
  storageKeySuffix: string;
}) {
  const completedModeTopics = buildCompletedModeTopicMap({
    memory,
    plan,
    state,
    storageKeySuffix,
    storedCompletedModeTopics: readStoredCompletedModeTopics(state),
  });

  return flattenCompletedModeTopicMap(completedModeTopics);
}

export function resolveStudentPracticeSyncState({
  memory,
  nextState,
  plan,
  previousState,
  storageKeySuffix,
}: {
  memory: LearningMemory;
  nextState: unknown;
  plan: LearningPlan | null;
  previousState: unknown;
  storageKeySuffix: string;
}) {
  const storedPreviousCompletedModeTopics = readStoredCompletedModeTopics(previousState);
  const previousCompletedModeTopics =
    Object.keys(storedPreviousCompletedModeTopics).length > 0
      ? storedPreviousCompletedModeTopics
      : buildCompletedModeTopicMap({
          memory,
          plan,
          state: previousState,
          storageKeySuffix,
          storedCompletedModeTopics: {},
        });
  const nextCompletedModeTopics = buildCompletedModeTopicMap({
    memory,
    plan,
    state: nextState,
    storageKeySuffix,
    storedCompletedModeTopics: previousCompletedModeTopics,
  });
  const previousCompletedTopics = flattenCompletedModeTopicMap(previousCompletedModeTopics);
  const nextCompletedTopics = flattenCompletedModeTopicMap(nextCompletedModeTopics);

  return {
    newlyCompletedTopics: diffTopics(nextCompletedTopics, previousCompletedTopics),
    nextCompletedTopics,
    persistedState: attachPracticeSyncMetadata(nextState, nextCompletedModeTopics),
    reopenedTopics: diffTopics(previousCompletedTopics, nextCompletedTopics),
  };
}
