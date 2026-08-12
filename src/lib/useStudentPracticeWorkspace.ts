'use client';

import { useEffect, useState } from 'react';
import type { StudentExerciseMode } from './studentPractice';
import {
  fetchStudentPracticeProgress,
  saveStudentPracticeProgress,
} from './studentPracticeProgressApi';
import {
  createStudentExerciseWorkspaceState,
  getStudentPracticeStorageKey,
  normalizeStudentExerciseWorkspaceState,
  type StudentExerciseWorkspaceState,
} from './studentPracticeWorkspace';

const STORAGE_WRITE_DELAY_MS = 300;

interface UseStudentPracticeWorkspaceOptions {
  readOnly?: boolean;
  storageKeySuffix: string;
  userId: string;
}

function readWorkspaceStateFromStorage(
  storageKey: string,
  modes: StudentExerciseMode[],
) {
  try {
    const storedValue = window.localStorage.getItem(storageKey);
    return normalizeStudentExerciseWorkspaceState(
      storedValue ? JSON.parse(storedValue) : null,
      modes,
    );
  } catch {
    return createStudentExerciseWorkspaceState(modes);
  }
}

export function useStudentPracticeWorkspace(
  modes: StudentExerciseMode[],
  { readOnly = false, storageKeySuffix, userId }: UseStudentPracticeWorkspaceOptions,
) {
  const storageKey = getStudentPracticeStorageKey(userId, storageKeySuffix);
  const [workspaceState, setWorkspaceState] = useState<StudentExerciseWorkspaceState>(() =>
    createStudentExerciseWorkspaceState(modes),
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    const localState = readWorkspaceStateFromStorage(storageKey, modes);
    setWorkspaceState(localState);
    setIsReady(false);

    async function loadServerState() {
      try {
        const progress = await fetchStudentPracticeProgress(storageKeySuffix);
        if (!disposed && progress?.state) {
          setWorkspaceState(
            normalizeStudentExerciseWorkspaceState(progress.state, modes),
          );
        }
      } catch {
        // Keep the local browser copy when the server copy is unavailable.
      } finally {
        if (!disposed) {
          setIsReady(true);
        }
      }
    }

    void loadServerState();

    return () => {
      disposed = true;
    };
  }, [modes, storageKey, storageKeySuffix]);

  useEffect(() => {
    if (!isReady || readOnly) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      window.localStorage.setItem(storageKey, JSON.stringify(workspaceState));
      void saveStudentPracticeProgress(storageKeySuffix, workspaceState).catch(() => {
        // Keep local persistence even if the server sync is temporarily unavailable.
      });
    }, STORAGE_WRITE_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [isReady, readOnly, storageKey, storageKeySuffix, workspaceState]);

  return {
    isReady,
    setWorkspaceState,
    workspaceState,
  };
}
