import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getStudentPracticeStorageKey,
  countCompletedStudentExerciseDrills,
  createStudentExerciseWorkspaceState,
  normalizeStudentExerciseWorkspaceState,
  summarizeStudentExerciseWorkspaceState,
} from '../src/lib/studentPracticeWorkspace.ts';

const MODES = [
  {
    id: 'foundation',
    title: '基础巩固',
    description: 'desc',
    drills: [
      { id: 'foundation-1', prompt: '先解释概念' },
      { id: 'foundation-2', prompt: '举一个例子' },
    ],
  },
];

test('createStudentExerciseWorkspaceState creates blank drill records', () => {
  const state = createStudentExerciseWorkspaceState(MODES);

  assert.equal(state.version, 1);
  assert.equal(state.modes.foundation.drills['foundation-1'].completed, false);
  assert.equal(state.modes.foundation.drills['foundation-1'].notes, '');
});

test('normalizeStudentExerciseWorkspaceState keeps only compatible mode drills', () => {
  const state = normalizeStudentExerciseWorkspaceState(
    {
      modes: {
        foundation: {
          drills: {
            'foundation-1': { completed: true, notes: 'done' },
            'other-drill': { completed: true, notes: 'ignore' },
          },
        },
      },
    },
    MODES,
  );

  assert.equal(state.modes.foundation.drills['foundation-1'].completed, true);
  assert.equal(state.modes.foundation.drills['foundation-1'].notes, 'done');
  assert.equal(
    Object.hasOwn(state.modes.foundation.drills, 'other-drill'),
    false,
  );
});

test('countCompletedStudentExerciseDrills counts only completed drills', () => {
  const count = countCompletedStudentExerciseDrills({
    drills: {
      a: { completed: true, notes: '' },
      b: { completed: false, notes: 'working' },
      c: { completed: true, notes: 'done' },
    },
  });

  assert.equal(count, 2);
});

test('summarizeStudentExerciseWorkspaceState returns completed and total counts', () => {
  const state = normalizeStudentExerciseWorkspaceState(
    {
      modes: {
        foundation: {
          drills: {
            'foundation-1': { completed: true, notes: '' },
            'foundation-2': { completed: false, notes: '' },
          },
        },
      },
    },
    MODES,
  );
  const summary = summarizeStudentExerciseWorkspaceState(state, MODES);

  assert.equal(summary.completed, 1);
  assert.equal(summary.total, 2);
});

test('getStudentPracticeStorageKey scopes by user and suffix', () => {
  assert.equal(
    getStudentPracticeStorageKey('user-1', 'recovery'),
    'ai-learning-studio.student-practice.user-1.recovery',
  );
});
