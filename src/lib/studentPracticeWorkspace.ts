import type { StudentExerciseMode } from './studentPractice.ts';

export interface StudentExerciseDrillRecord {
  completed: boolean;
  notes: string;
}

export interface StudentExerciseModeRecord {
  drills: Record<string, StudentExerciseDrillRecord>;
}

export interface StudentExerciseWorkspaceState {
  modes: Record<string, StudentExerciseModeRecord>;
  version: 1;
}

export function getStudentPracticeStorageKey(
  userId: string,
  storageKeySuffix = 'modes',
) {
  return `ai-learning-studio.student-practice.${userId}.${storageKeySuffix}`;
}

export function createStudentExerciseWorkspaceState(
  modes: StudentExerciseMode[],
): StudentExerciseWorkspaceState {
  return {
    modes: Object.fromEntries(
      modes.map((mode) => [
        mode.id,
        {
          drills: Object.fromEntries(
            mode.drills.map((drill) => [
              drill.id,
              {
                completed: false,
                notes: '',
              },
            ]),
          ),
        },
      ]),
    ),
    version: 1,
  };
}

export function normalizeStudentExerciseWorkspaceState(
  value: unknown,
  modes: StudentExerciseMode[],
): StudentExerciseWorkspaceState {
  const fallback = createStudentExerciseWorkspaceState(modes);

  if (!value || typeof value !== 'object') {
    return fallback;
  }

  const candidate = value as Partial<StudentExerciseWorkspaceState>;

  return {
    version: 1,
    modes: Object.fromEntries(
      modes.map((mode) => [
        mode.id,
        {
          drills: Object.fromEntries(
            mode.drills.map((drill) => {
              const storedMode =
                candidate.modes && typeof candidate.modes === 'object'
                  ? candidate.modes[mode.id]
                  : null;
              const storedDrill =
                storedMode &&
                typeof storedMode === 'object' &&
                'drills' in storedMode &&
                storedMode.drills &&
                typeof storedMode.drills === 'object'
                  ? storedMode.drills[drill.id]
                  : null;

              return [
                drill.id,
                {
                  completed:
                    !!storedDrill &&
                    typeof storedDrill === 'object' &&
                    'completed' in storedDrill &&
                    storedDrill.completed === true,
                  notes:
                    !!storedDrill &&
                    typeof storedDrill === 'object' &&
                    'notes' in storedDrill &&
                    typeof storedDrill.notes === 'string'
                      ? storedDrill.notes
                      : '',
                },
              ];
            }),
          ),
        },
      ]),
    ),
  };
}

export function countCompletedStudentExerciseDrills(
  modeRecord: StudentExerciseModeRecord | null | undefined,
) {
  if (!modeRecord) {
    return 0;
  }

  return Object.values(modeRecord.drills).filter((drill) => drill.completed).length;
}

export function summarizeStudentExerciseWorkspaceState(
  state: StudentExerciseWorkspaceState,
  modes: StudentExerciseMode[],
) {
  return {
    completed: modes.reduce(
      (sum, mode) => sum + countCompletedStudentExerciseDrills(state.modes[mode.id]),
      0,
    ),
    total: modes.reduce((sum, mode) => sum + mode.drills.length, 0),
  };
}
