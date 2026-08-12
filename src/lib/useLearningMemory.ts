'use client';

import { useEffect, useState } from 'react';
import type { ChatMessage } from './chatArtifacts';
import {
  createEmptyLearningMemory,
  normalizeLearningMemory,
  type LearningMemory,
} from './learningMemory';

interface MemoryApiResponse {
  memory?: LearningMemory;
}

async function parseMemoryResponse(response: Response) {
  const payload = (await response.json()) as MemoryApiResponse;
  return normalizeLearningMemory(payload.memory);
}

export function useLearningMemory() {
  const [learningMemory, setLearningMemory] = useState<LearningMemory>(
    createEmptyLearningMemory(),
  );
  const [isMemoryReady, setIsMemoryReady] = useState(false);
  const [isMemoryRefreshing, setIsMemoryRefreshing] = useState(false);

  async function loadLearningMemory() {
    const response = await fetch('/api/memory', {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error('Failed to load learning memory.');
    }

    return parseMemoryResponse(response);
  }

  useEffect(() => {
    let isDisposed = false;

    async function initializeLearningMemory() {
      try {
        const memory = await loadLearningMemory();
        if (!isDisposed) {
          setLearningMemory(memory);
        }
      } catch {
        if (!isDisposed) {
          setLearningMemory(createEmptyLearningMemory());
        }
      } finally {
        if (!isDisposed) {
          setIsMemoryReady(true);
        }
      }
    }

    void initializeLearningMemory();

    return () => {
      isDisposed = true;
    };
  }, []);

  async function refreshLearningMemory(messages: ChatMessage[]) {
    setIsMemoryRefreshing(true);

    try {
      const response = await fetch('/api/memory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: messages.map(({ role, content }) => ({ role, content })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to refresh learning memory.');
      }

      setLearningMemory(await parseMemoryResponse(response));
      return true;
    } catch {
      return false;
    } finally {
      setIsMemoryRefreshing(false);
    }
  }

  async function clearLearningMemory() {
    setIsMemoryRefreshing(true);

    try {
      const response = await fetch('/api/memory', {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to clear learning memory.');
      }

      setLearningMemory(await parseMemoryResponse(response));
    } catch {
      return;
    } finally {
      setIsMemoryRefreshing(false);
    }
  }

  async function reloadLearningMemory() {
    setIsMemoryRefreshing(true);

    try {
      setLearningMemory(await loadLearningMemory());
    } catch {
      return;
    } finally {
      setIsMemoryRefreshing(false);
    }
  }

  return {
    clearLearningMemory,
    isMemoryReady,
    isMemoryRefreshing,
    learningMemory,
    reloadLearningMemory,
    refreshLearningMemory,
  };
}
