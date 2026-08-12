'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from './chatArtifacts';
import type { ChatMessageStructuredData } from './chatMessageMetadata';

interface StreamingAssistantState {
  content: string;
  messageId: string;
  sessionId: string;
  structuredData: ChatMessageStructuredData | null;
}

export function useStreamedAssistantMessage() {
  const [state, setState] = useState<StreamingAssistantState | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const contentRef = useRef('');
  const stateRef = useRef<StreamingAssistantState | null>(null);
  const structuredDataRef = useRef<ChatMessageStructuredData | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const flush = useCallback(() => {
    animationFrameIdRef.current = null;

    setState((current) => {
      if (!current || current.content === contentRef.current) {
        return current;
      }

      return {
        ...current,
        content: contentRef.current,
      };
    });
  }, []);

  const scheduleFlush = useCallback(() => {
    if (typeof window === 'undefined' || animationFrameIdRef.current !== null) {
      return;
    }

    animationFrameIdRef.current = window.requestAnimationFrame(flush);
  }, [flush]);

  const clear = useCallback(() => {
    if (typeof window !== 'undefined' && animationFrameIdRef.current !== null) {
      window.cancelAnimationFrame(animationFrameIdRef.current);
    }

    animationFrameIdRef.current = null;
    contentRef.current = '';
    structuredDataRef.current = null;
    stateRef.current = null;
    setState(null);
  }, []);

  useEffect(() => clear, [clear]);

  const beginStreaming = useCallback((sessionId: string, messageId: string) => {
    if (typeof window !== 'undefined' && animationFrameIdRef.current !== null) {
      window.cancelAnimationFrame(animationFrameIdRef.current);
    }

    animationFrameIdRef.current = null;
    contentRef.current = '';
    structuredDataRef.current = null;

    const nextState: StreamingAssistantState = {
      content: '',
      messageId,
      sessionId,
      structuredData: null,
    };
    stateRef.current = nextState;
    setState(nextState);
  }, []);

  const appendDelta = useCallback((delta: string) => {
    if (!stateRef.current) {
      return;
    }

    contentRef.current += delta;
    scheduleFlush();
  }, [scheduleFlush]);

  const replaceContent = useCallback((content: string) => {
    if (!stateRef.current) {
      return;
    }

    contentRef.current = content;
    setState((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        content,
      };
    });
  }, []);

  const setStructuredData = useCallback((structuredData: ChatMessageStructuredData | null) => {
    structuredDataRef.current = structuredData;
    setState((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        structuredData,
      };
    });
  }, []);

  const getFinalMessage = useCallback((): ChatMessage | null => {
    const current = stateRef.current;
    if (!current) {
      return null;
    }

    return {
      content: contentRef.current,
      id: current.messageId,
      role: 'assistant',
      structuredData: structuredDataRef.current,
    };
  }, []);

  const streamingAssistant =
    state === null
      ? null
      : {
          content: state.content,
          id: state.messageId,
          role: 'assistant' as const,
          structuredData: state.structuredData,
        };

  return {
    appendDelta,
    beginStreaming,
    clearStreaming: clear,
    getFinalMessage,
    replaceContent,
    setStructuredData,
    streamingAssistant,
    streamingSessionId: state?.sessionId ?? null,
  };
}
