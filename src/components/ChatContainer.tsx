'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import ArtifactPanel from './ArtifactPanel';
import InputArea from './InputArea';
import LearningPlanComposerDialog from './LearningPlanComposerDialog';
import LongTaskProgressNotice from './LongTaskProgressNotice';
import MessageList from './MessageList';
import StageAssessmentDialog from './StageAssessmentDialog';
import TeachingModeStatus from './TeachingModeStatus';
import UserSessionControls from './UserSessionControls';
import WorkspaceSidebar from './WorkspaceSidebar';
import type { ChatMessage } from '@/lib/chatArtifacts';
import { getArtifacts } from '@/lib/chatArtifacts';
import { createId } from '@/lib/createId';
import {
  buildLearningStageKickoffPrompt,
  buildLearningStageQuickCheckPrompt,
} from '@/lib/learningStageKickoffPrompt';
import {
  appendChatSessionMessage,
  fetchChatSession,
  patchChatSessionMetadata,
  refreshChatSessionSummary,
  removeChatSession,
  saveChatSession,
} from '@/lib/chatSessionApi';
import { stripInternalAnswerAreaSubmissionInstructions } from '@/lib/chatAnswerArea';
import {
  createChatSession,
  sortChatSessionListItems,
  toChatSessionListItem,
  type ChatSession,
  type ChatSessionListItem,
} from '@/lib/chatSessions';
import {
  normalizeChatMessageStructuredData,
  type ChatMessageLearningPlanContext,
} from '@/lib/chatMessageMetadata';
import type { ChatTeachingMode } from '@/lib/chatTeachingMode';
import { shouldRefreshChatSessionSummary } from '@/lib/chatSessionSummary';
import { parseChatStreamChunk } from '@/lib/chatStreamProtocol';
import { buildChatPostProcessPlan } from '@/lib/chatPostProcessPolicy';
import {
  getCurrentLearningPlanStage,
  type LearningPlan,
  type LearningPlanAssessment,
  type LearningPlanAttempt,
  type LearningPlanDraft,
} from '@/lib/learningPlan';
import type { AppUser } from '@/lib/authTypes';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import {
  formatStudentTutorKickoffLabel,
  formatStudentTutorStageLabel,
  getStudentTutorWorkspaceConfig,
} from '@/lib/studentTutorWorkspace';
import { useLearningMemory } from '@/lib/useLearningMemory';
import { useLearningPlan } from '@/lib/useLearningPlan';
import { usePersistentChatState } from '@/lib/usePersistentChatState';
import { useStreamedAssistantMessage } from '@/lib/useStreamedAssistantMessage';
import { findStudentTutorRestoredSession } from '@/lib/studentTutor';

const STUDIO_WELCOME_MESSAGE = `你好，我是晓数，欢迎来到认知实验室。

你可以把这里当成一个一起推演和拆解问题的地方。无论是数学概念、算法过程、证明思路还是代码细节，我都会尽量先帮你建立直觉，再一步步展开。如果某个知识点适合观察和操作，我也会配上交互式演示，帮助你真正看懂它。`;

const MOBILE_PROMPTS_BY_VARIANT = {
  studio: [
    '请用交互 HTML 解释快速排序分区过程',
    '把傅里叶级数做成可调参数的小实验',
    '做一个能自己操作的概率分布演示页面',
  ],
} as const;

function createMessage(
  role: ChatMessage['role'],
  content: string,
  structuredData?: ChatMessage['structuredData'],
): ChatMessage {
  return {
    id: createId(),
    role,
    content,
    structuredData: structuredData ?? null,
  };
}

/** 用户按下「停止等待」后 fetch 抛出的是 AbortError，它不是故障，措辞要区分开。 */
function isStreamAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

function createInitialMessages(
  experienceVariant: 'studio' | 'student',
  studentTheme: StudentAgeTheme,
) {
  return [
    createMessage(
      'assistant',
      experienceVariant === 'student'
        ? getStudentTutorWorkspaceConfig(studentTheme).welcomeMessage
        : STUDIO_WELCOME_MESSAGE,
    ),
  ];
}

function getStageKickoffDisplayLabel(
  action: '开始' | '继续',
  stage: NonNullable<ReturnType<typeof getCurrentLearningPlanStage>>,
  studentTheme: StudentAgeTheme,
) {
  return formatStudentTutorKickoffLabel(
    action,
    studentTheme,
    stage.stageIndex,
    stage.title,
  );
}

function formatUserMessageContent(content: string, attachments: File[]) {
  const trimmed = content.trim();
  const baseContent =
    trimmed || (attachments.length > 0 ? '请帮我解释我上传的材料内容。' : '');

  if (attachments.length === 0) {
    return baseContent;
  }

  return `${baseContent}\n\n附件：${attachments.map((file) => file.name).join('、')}`;
}

function buildLearningPlanMessageContext(
  plan: Pick<LearningPlan, 'id' | 'title'>,
  stage: NonNullable<ReturnType<typeof getCurrentLearningPlanStage>>,
): ChatMessageLearningPlanContext {
  return {
    planId: plan.id,
    planTitle: plan.title,
    stageId: stage.id,
    stageIndex: stage.stageIndex,
    stageTitle: stage.title,
  };
}

async function readChatErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as {
      error?: unknown;
      message?: unknown;
    };
    if (typeof payload.message === 'string' && payload.message.trim()) {
      return payload.message;
    }

    if (typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error;
    }
  } catch {
    // The response may be a stream or non-JSON error page.
  }

  return '这次请求失败了。请稍后再试。';
}

interface OutgoingMessageInput {
  displayContent?: string;
  learningPlanContext?: ChatMessageLearningPlanContext;
  requestContent: string;
}

interface InitialLaunchRequest {
  id: string;
  input: OutgoingMessageInput;
  startFresh?: boolean;
}

interface ChatContainerProps {
  currentUser: AppUser;
  experienceVariant?: 'studio' | 'student';
  heightMode?: 'screen' | 'fill';
  initialLaunchRequest?: InitialLaunchRequest | null;
  preferredActiveSessionId?: string | null;
  initialSession: ChatSession | null;
  initialSessionSummaries: ChatSessionListItem[];
  studentTheme?: StudentAgeTheme;
}

export default function ChatContainer({
  currentUser,
  experienceVariant = 'studio',
  heightMode = 'screen',
  initialLaunchRequest = null,
  preferredActiveSessionId = null,
  initialSession,
  initialSessionSummaries,
  studentTheme = 'teen',
}: ChatContainerProps) {
  const isStudentExperience = experienceVariant === 'student';
  const router = useRouter();
  const studentWorkspaceConfig = useMemo(
    () => getStudentTutorWorkspaceConfig(studentTheme),
    [studentTheme],
  );
  const mobilePrompts = isStudentExperience
    ? studentWorkspaceConfig.mobilePrompts
    : MOBILE_PROMPTS_BY_VARIANT.studio;
  const {
    activeSessionId,
    hydrationSource,
    initialSession: initialLocalSession,
    isStorageReady,
    isTopAreaCollapsed,
    sessionSummaries,
    sessions,
    setActiveSessionId,
    setIsTopAreaCollapsed,
    setSessionSummaries,
    setSessions,
  } = usePersistentChatState({
    createInitialMessages: () =>
      createInitialMessages(experienceVariant, studentTheme),
    initialSession,
    initialSessionSummaries,
    preferredActiveSessionId,
    userId: currentUser.id,
  });
  const {
    appendDelta,
    beginStreaming,
    clearStreaming,
    getFinalMessage,
    replaceContent: replaceStreamingContent,
    setStructuredData: setStreamingStructuredData,
    streamingAssistant,
    streamingSessionId,
  } = useStreamedAssistantMessage();
  const {
    clearLearningMemory,
    isMemoryReady,
    isMemoryRefreshing,
    learningMemory,
    reloadLearningMemory,
    refreshLearningMemory,
  } = useLearningMemory();
  const {
    advanceStage,
    currentPlan,
    deletePlan,
    generateAssessment,
    generatePlan,
    isPlanBusy,
    isPlanReady,
    planBusyStartedAt,
    planBusyTask,
    refreshStageProgress,
    savePlan,
    startStage,
    submitAssessment,
  } = useLearningPlan();
  const [activeAssessment, setActiveAssessment] = useState<LearningPlanAssessment | null>(null);
  const [activeAssessmentAttempt, setActiveAssessmentAttempt] =
    useState<LearningPlanAttempt | null>(null);
  const [isAssessmentOpen, setIsAssessmentOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // 最近一次收到流式内容的时间。等待期的提示按「多久没有新内容」分级，而不是按总耗时。
  const [streamProgressAt, setStreamProgressAt] = useState<number | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(false);
  const [isPlanComposerOpen, setIsPlanComposerOpen] = useState(false);
  const [planFeedback, setPlanFeedback] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isArtifactPanelOpen, setIsArtifactPanelOpen] = useState(false);
  const [hasBackfilledStoredSessions, setHasBackfilledStoredSessions] = useState(false);
  const lastSummaryRefreshKeyRef = useRef(new Map<string, string>());
  const lastStageProgressRefreshKeyRef = useRef(new Map<string, string>());
  const lastMemoryRefreshKeyRef = useRef<string | null>(null);
  const initialLaunchHandledRef = useRef<string | null>(null);
  const initialLaunchFreshStartedRef = useRef<string | null>(null);
  const handleNewConversationRef = useRef(handleNewConversation);
  const sendMessageRef = useRef(sendMessage);
  const streamAbortRef = useRef<AbortController | null>(null);
  const streamProgressAtRef = useRef<number | null>(null);

  const upsertSessionSummary = useCallback((summary: ChatSessionListItem) => {
    setSessionSummaries((current) =>
      sortChatSessionListItems([
        ...current.filter((item) => item.id !== summary.id),
        summary,
      ]),
    );
  }, [setSessionSummaries]);

  const removeSessionSummary = useCallback((sessionId: string) => {
    setSessionSummaries((current) =>
      current.filter((item) => item.id !== sessionId),
    );
  }, [setSessionSummaries]);

  function queueSaveChatSession(session: ChatSession) {
    return saveChatSession(session).then(
      () => true,
      (error) => {
        console.warn('Failed to persist chat session.', error);
        return false;
      },
    );
  }

  function queuePatchChatSession(sessionId: string, patch: {
    customTitle?: string | null;
    isPinned?: boolean;
    selectedArtifactId?: string | null;
    teachingMode?: ChatTeachingMode;
    updatedAt?: number;
  }) {
    void patchChatSessionMetadata(sessionId, patch).catch((error) => {
      console.warn('Failed to patch chat session metadata.', error);
    });
  }

  function queueAppendChatSessionMessage(
    sessionId: string,
    message: ChatMessage,
    patch?: {
      customTitle?: string | null;
      isPinned?: boolean;
      selectedArtifactId?: string | null;
      teachingMode?: ChatTeachingMode;
      updatedAt?: number;
    },
  ) {
    return appendChatSessionMessage(sessionId, message, patch).then(
      () => true,
      (error) => {
        console.warn('Failed to append chat session message.', error);
        return false;
      },
    );
  }

  function queueDeleteChatSession(sessionId: string) {
    void removeChatSession(sessionId).catch((error) => {
      console.warn('Failed to delete chat session.', error);
    });
  }

  useEffect(() => {
    if (!isStorageReady || hydrationSource !== 'storage' || hasBackfilledStoredSessions) {
      return;
    }

    setHasBackfilledStoredSessions(true);
    void Promise.all(
      sessions.map((session) =>
        saveChatSession(session).catch((error) => {
          console.warn('Failed to backfill stored chat session.', error);
        })),
    );
  }, [hasBackfilledStoredSessions, hydrationSource, isStorageReady, sessions]);

  useEffect(() => {
    if (!isStorageReady || hydrationSource !== 'fresh') {
      return;
    }

    queueSaveChatSession(initialLocalSession);
    upsertSessionSummary(toChatSessionListItem(initialLocalSession));
  }, [hydrationSource, initialLocalSession, isStorageReady, upsertSessionSummary]);

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeSessionId) ?? null,
    [activeSessionId, sessions],
  );
  const persistedMessages = useMemo(
    () => activeSession?.messages ?? [],
    [activeSession],
  );
  const messages = useMemo(() => {
    if (!streamingAssistant || streamingSessionId !== activeSession?.id) {
      return persistedMessages;
    }

    return persistedMessages.concat(streamingAssistant);
  }, [activeSession?.id, persistedMessages, streamingAssistant, streamingSessionId]);
  const selectedArtifactId = activeSession?.selectedArtifactId ?? null;
  const artifacts = useMemo(() => getArtifacts(persistedMessages), [persistedMessages]);
  const latestArtifactId = artifacts[artifacts.length - 1]?.id ?? null;
  const selectedArtifact = useMemo(
    () =>
      artifacts.find((artifact) => artifact.id === selectedArtifactId) ??
      artifacts[artifacts.length - 1] ??
      null,
    [artifacts, selectedArtifactId],
  );
  const currentPlanStage = useMemo(
    () => getCurrentLearningPlanStage(currentPlan),
    [currentPlan],
  );
  const contentWidthClass =
    isStudentExperience && studentTheme === 'junior'
      ? isArtifactPanelOpen
        ? 'max-w-4xl'
        : 'max-w-3xl'
      : isArtifactPanelOpen
        ? 'max-w-4xl'
        : 'max-w-6xl';
  const activeTeachingMode = activeSession?.teachingMode ?? 'auto';
  const compactTopSummary = useMemo(
    () =>
      currentPlan?.status === 'active' && currentPlanStage
        ? `${currentPlan.title} · ${formatStudentTutorStageLabel(studentTheme, currentPlanStage.stageIndex)} ${currentPlanStage.title}`
        : isStudentExperience
          ? studentWorkspaceConfig.headerTitle
          : '交互式教学聊天工作台',
    [currentPlan, currentPlanStage, isStudentExperience, studentTheme, studentWorkspaceConfig],
  );
  const sidebarSessions = useMemo(
    () => sortChatSessionListItems(sessionSummaries),
    [sessionSummaries],
  );
  const shellClass = isStudentExperience
    ? `theme-shell-student theme-student-${studentTheme}`
    : 'theme-shell-studio';

  useEffect(() => {
    if (
      !activeSessionId ||
      activeSession ||
      !sessionSummaries.some((session) => session.id === activeSessionId)
    ) {
      return;
    }

    let cancelled = false;
    setIsSessionLoading(true);

    void fetchChatSession(activeSessionId)
      .then((session) => {
        if (cancelled || !session) {
          return;
        }

        setSessions((current) => {
          if (current.some((item) => item.id === session.id)) {
            return current.map((item) => (item.id === session.id ? session : item));
          }

          return [...current, session];
        });
        upsertSessionSummary(toChatSessionListItem(session));
      })
      .catch((error) => {
        if (!cancelled) {
          console.warn('Failed to load chat session details.', error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsSessionLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSession, activeSessionId, sessionSummaries, setSessions, upsertSessionSummary]);

  useEffect(() => {
    if (!activeSession) {
      return;
    }

    const hasSelectedArtifact =
      !!selectedArtifactId &&
      artifacts.some((artifact) => artifact.id === selectedArtifactId);

    if (hasSelectedArtifact || latestArtifactId === selectedArtifactId) {
      return;
    }

    const updatedSession = {
      ...activeSession,
      selectedArtifactId: latestArtifactId,
      updatedAt: Date.now(),
    };

    setSessions((current) =>
      current.map((session) =>
        session.id === activeSession.id
          ? updatedSession
          : session,
      ),
    );
    queuePatchChatSession(updatedSession.id, {
      selectedArtifactId: updatedSession.selectedArtifactId,
      updatedAt: updatedSession.updatedAt,
    });
  }, [activeSession, artifacts, latestArtifactId, selectedArtifactId, setSessions]);

  function updateSession(
    sessionId: string,
    updater: (session: ChatSession) => ChatSession,
  ) {
    setSessions((current) =>
      current.map((session) =>
        session.id === sessionId ? updater(session) : session,
      ),
    );
  }

  function selectArtifact(artifactId: string) {
    if (!activeSession) {
      return;
    }

    const updatedSession = {
      ...activeSession,
      selectedArtifactId: artifactId,
      updatedAt: Date.now(),
    };

    updateSession(activeSession.id, () => ({
      ...updatedSession,
    }));
    queuePatchChatSession(updatedSession.id, {
      selectedArtifactId: updatedSession.selectedArtifactId,
      updatedAt: updatedSession.updatedAt,
    });
  }

  function handleArtifactPanelToggle(artifactId: string) {
    if (!activeSession) {
      return;
    }

    const isSameArtifact = selectedArtifactId === artifactId;
    selectArtifact(artifactId);
    setIsArtifactPanelOpen((current) => (current && isSameArtifact ? false : true));
  }

  function handleNewConversation() {
    if (isLoading) {
      return;
    }

    const nextSession = createChatSession(
      createInitialMessages(experienceVariant, studentTheme),
    );
    setSessions((current) => [nextSession, ...current]);
    upsertSessionSummary(toChatSessionListItem(nextSession));
    setActiveSessionId(nextSession.id);
    setIsArtifactPanelOpen(false);
    queueSaveChatSession(nextSession);
  }

  handleNewConversationRef.current = handleNewConversation;

  function handleSessionSelect(sessionId: string) {
    if (isLoading) {
      return;
    }

    setActiveSessionId(sessionId);
    setIsArtifactPanelOpen(false);
  }

  function handleSessionDelete(sessionId: string) {
    if (isLoading) {
      return;
    }

    queueDeleteChatSession(sessionId);
    const remainingSessions = sessions.filter((session) => session.id !== sessionId);
    const remainingSessionSummaries = sessionSummaries.filter((session) => session.id !== sessionId);
    removeSessionSummary(sessionId);
    setSessions(remainingSessions);

    if (remainingSessionSummaries.length === 0) {
      const nextSession = createChatSession(
        createInitialMessages(experienceVariant, studentTheme),
      );
      setSessions([nextSession]);
      upsertSessionSummary(toChatSessionListItem(nextSession));
      setActiveSessionId(nextSession.id);
      setIsArtifactPanelOpen(false);
      queueSaveChatSession(nextSession);
      return;
    }

    if (activeSessionId !== sessionId) {
      return;
    }

    const [nextActiveSession] = sortChatSessionListItems(remainingSessionSummaries);

    setActiveSessionId(nextActiveSession.id);
    setIsArtifactPanelOpen(false);
  }

  function handleSessionRename(sessionId: string, title: string) {
    if (isLoading) {
      return;
    }

    const nextSummary = sessionSummaries.find((session) => session.id === sessionId);
    if (!nextSummary) {
      return;
    }

    const updatedAt = Date.now();
    const nextSession = sessions.find((session) => session.id === sessionId);
    if (nextSession) {
      const updatedSession = {
        ...nextSession,
        customTitle: title.trim(),
        updatedAt,
      };

      updateSession(sessionId, () => ({
        ...updatedSession,
      }));
      upsertSessionSummary(toChatSessionListItem(updatedSession));
    } else {
      upsertSessionSummary({
        ...nextSummary,
        title: title.trim(),
        updatedAt,
      });
    }

    queuePatchChatSession(sessionId, {
      customTitle: title.trim(),
      updatedAt,
    });
  }

  function handleSessionPinToggle(sessionId: string) {
    if (isLoading) {
      return;
    }

    const nextSummary = sessionSummaries.find((session) => session.id === sessionId);
    if (!nextSummary) {
      return;
    }

    const nextPinned = !nextSummary.isPinned;
    const updatedAt = Date.now();
    const nextSession = sessions.find((session) => session.id === sessionId);

    if (nextSession) {
      const updatedSession = {
        ...nextSession,
        isPinned: nextPinned,
        updatedAt,
      };

      updateSession(sessionId, () => ({
        ...updatedSession,
      }));
      upsertSessionSummary(toChatSessionListItem(updatedSession));
    } else {
      upsertSessionSummary({
        ...nextSummary,
        isPinned: nextPinned,
        updatedAt,
      });
    }

    queuePatchChatSession(sessionId, {
      isPinned: nextPinned,
      updatedAt,
    });
  }

  function handleTeachingModeChange(mode: ChatTeachingMode) {
    if (!activeSession || isLoading) {
      return;
    }

    const updatedSession = {
      ...activeSession,
      teachingMode: mode,
      updatedAt: Date.now(),
    };

    updateSession(activeSession.id, () => ({
      ...updatedSession,
    }));
    queuePatchChatSession(updatedSession.id, {
      teachingMode: updatedSession.teachingMode,
      updatedAt: updatedSession.updatedAt,
    });
  }

  function handleSelectionFollowUp(selectedText: string) {
    const normalizedSelection = selectedText.replace(/\s+/g, ' ').trim();
    if (!normalizedSelection) {
      return;
    }

    const excerpt =
      normalizedSelection.length > 220
        ? `${normalizedSelection.slice(0, 220).trim()}…`
        : normalizedSelection;

    void sendMessage(
      `请基于我刚才选中的这段内容继续讲解，结合上下文说明它的含义、作用和容易误解的点：\n“${excerpt}”`,
    );
  }

  /**
   * 记录「刚收到新内容」。节流到秒级：每个 token 都写一次 state 会让等待提示跟着重渲染，
   * 而提示精度只到秒，没有必要。
   */
  function markStreamProgress(isStart = false) {
    const now = Date.now();
    if (
      !isStart &&
      streamProgressAtRef.current !== null &&
      now - streamProgressAtRef.current < 1000
    ) {
      return;
    }

    streamProgressAtRef.current = now;
    setStreamProgressAt(now);
  }

  function handleStreamCancel() {
    streamAbortRef.current?.abort();
  }

  async function sendMessage(
    content: string | OutgoingMessageInput,
    attachments: File[] = [],
  ) {
    if (isLoading || !activeSession) {
      return;
    }

    const planForMessage = currentPlan?.status === 'active' ? currentPlan : null;
    const stageForMessage = getCurrentLearningPlanStage(planForMessage);
    const messageInput =
      typeof content === 'string'
        ? {
            displayContent: content,
            requestContent: content,
          }
        : content;
    const displayUserContent = formatUserMessageContent(
      messageInput.displayContent ?? messageInput.requestContent,
      attachments,
    );
    const requestUserContent = formatUserMessageContent(
      messageInput.requestContent,
      attachments,
    );
    const learningPlanContext =
      messageInput.learningPlanContext ??
      (planForMessage && stageForMessage
        ? buildLearningPlanMessageContext(planForMessage, stageForMessage)
        : null);

    const userMessage = createMessage(
      'user',
      displayUserContent,
      learningPlanContext
        ? {
            attachmentSummary: null,
            learningPlanContext,
            warnings: [],
          }
        : null,
    );
    const assistantMessage = createMessage('assistant', '');
    const outgoingMessages = [...activeSession.messages, userMessage];
    const startedSession: ChatSession = {
      ...activeSession,
      messages: outgoingMessages,
      selectedArtifactId: null,
      updatedAt: Date.now(),
    };

    updateSession(activeSession.id, () => ({
      ...startedSession,
    }));
    beginStreaming(activeSession.id, assistantMessage.id);
    setIsLoading(true);
    const abortController = new AbortController();
    streamAbortRef.current = abortController;
    markStreamProgress(true);
    const persistStartedSession = activeSession.messages.length <= 1
      ? queueSaveChatSession(startedSession)
      : queueAppendChatSessionMessage(activeSession.id, userMessage, {
          selectedArtifactId: null,
          updatedAt: startedSession.updatedAt,
        });

    try {
      const requestMessages = [
        ...activeSession.messages.map(({ role, content: messageContent }) => ({
          role,
          content:
            role === 'user'
              ? stripInternalAnswerAreaSubmissionInstructions(messageContent)
              : messageContent,
        })),
        {
          role: 'user' as const,
          content: requestUserContent,
        },
      ];

      const response = attachments.length > 0
        ? await fetch('/api/chat', {
            method: 'POST',
            signal: abortController.signal,
            body: (() => {
              const formData = new FormData();
              formData.set('messages', JSON.stringify(requestMessages));
              formData.set('sessionId', activeSession.id);
              formData.set('teachingMode', activeTeachingMode);
              attachments.forEach((file) => formData.append('attachments', file));
              return formData;
            })(),
          })
        : await fetch('/api/chat', {
            method: 'POST',
            signal: abortController.signal,
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messages: requestMessages,
              sessionId: activeSession.id,
              teachingMode: activeTeachingMode,
            }),
          });

      if (!response.ok || !response.body) {
        if (response.status === 401) {
          router.replace('/login');
          router.refresh();
          throw new Error('登录已失效，请重新登录。');
        }

        throw new Error(await readChatErrorMessage(response));
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let chunkBuffer = '';
      let fullContent = '';
      let finalStructuredData = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        markStreamProgress();
        chunkBuffer += decoder.decode(value, { stream: true });
        const parsedChunk = parseChatStreamChunk(chunkBuffer);
        chunkBuffer = parsedChunk.pending;

        for (const event of parsedChunk.events) {
          if (event.type === 'text_delta') {
            fullContent += event.delta;
            appendDelta(event.delta);
            continue;
          }

          if (event.type === 'text_replace') {
            fullContent = event.content;
            replaceStreamingContent(event.content);
            continue;
          }

          finalStructuredData = normalizeChatMessageStructuredData({
            attachmentSummary: event.meta.attachmentSummary,
            warnings: event.response.warnings,
          });
          setStreamingStructuredData(finalStructuredData);
        }
      }

      chunkBuffer += decoder.decode();
      const finalChunk = parseChatStreamChunk(chunkBuffer);

      for (const event of finalChunk.events) {
        if (event.type === 'text_delta') {
          fullContent += event.delta;
          appendDelta(event.delta);
          continue;
        }

        if (event.type === 'text_replace') {
          fullContent = event.content;
          replaceStreamingContent(event.content);
          continue;
        }

        finalStructuredData = normalizeChatMessageStructuredData({
          attachmentSummary: event.meta.attachmentSummary,
          warnings: event.response.warnings,
        });
        setStreamingStructuredData(finalStructuredData);
      }
      const finalizedAssistantMessage = getFinalMessage() ?? {
        ...assistantMessage,
        content: fullContent,
        structuredData: finalStructuredData,
      };
      clearStreaming();
      const finalizedMessages = outgoingMessages.concat(finalizedAssistantMessage);
      const finalizedSession: ChatSession = {
        ...activeSession,
        messages: finalizedMessages,
        selectedArtifactId: null,
        updatedAt: Date.now(),
      };
      const finalizedMessageContext = finalizedMessages.map(({ content: messageContent, role }) => ({
        content: messageContent,
        role,
      }));
      const postProcessPlan = buildChatPostProcessPlan({
        messages: finalizedMessageContext,
        stageId: stageForMessage?.id ?? null,
        stageStatus: stageForMessage?.status ?? null,
      });

      updateSession(activeSession.id, () => ({
        ...finalizedSession,
      }));
      upsertSessionSummary(toChatSessionListItem(finalizedSession));
      void persistStartedSession.then((didPersistStartedSession) =>
        didPersistStartedSession
          ? queueAppendChatSessionMessage(activeSession.id, finalizedAssistantMessage, {
              updatedAt: finalizedSession.updatedAt,
            })
          : queueSaveChatSession(finalizedSession),
      );
      void Promise.resolve()
        .then(() => {
          const summaryRefreshKey = postProcessPlan.summary.key;

          if (
            !summaryRefreshKey ||
            !shouldRefreshChatSessionSummary(finalizedMessages) ||
            lastSummaryRefreshKeyRef.current.get(activeSession.id) === summaryRefreshKey
          ) {
            return undefined;
          }

          return refreshChatSessionSummary(
            activeSession.id,
            finalizedMessageContext,
          ).then(() => {
            lastSummaryRefreshKeyRef.current.set(activeSession.id, summaryRefreshKey);
          });
        })
        .catch((error) => {
          console.warn('Failed to refresh chat session summary.', error);
        });

      if (fullContent.trim()) {
        if (
          postProcessPlan.learningMemory.key &&
          lastMemoryRefreshKeyRef.current !== postProcessPlan.learningMemory.key
        ) {
          void refreshLearningMemory(finalizedMessages).then((didRefresh) => {
            if (didRefresh) {
              lastMemoryRefreshKeyRef.current = postProcessPlan.learningMemory.key;
            }
          }).catch((error) => {
            console.warn('Failed to refresh learning memory.', error);
          });
        }

        if (
          planForMessage &&
          stageForMessage &&
          postProcessPlan.stageProgress.key &&
          lastStageProgressRefreshKeyRef.current.get(stageForMessage.id) !==
            postProcessPlan.stageProgress.key
        ) {
          void refreshStageProgress(
            planForMessage.id,
            stageForMessage.id,
            finalizedMessageContext,
          ).then(() => {
            lastStageProgressRefreshKeyRef.current.set(
              stageForMessage.id,
              postProcessPlan.stageProgress.key as string,
            );
          }).catch((error) => {
            console.warn('Failed to refresh stage progress.', error);
          });
        }
      }
    } catch (error) {
      clearStreaming();
      const errorMessage = isStreamAbortError(error)
        ? '已停止等待这次回答。你可以直接重新发送，或者把问题拆小一点再问。'
        : error instanceof Error
          ? error.message
          : '这次请求失败了。请稍后再试。';
      const erroredSession: ChatSession = {
        ...activeSession,
        messages: startedSession.messages.concat({
          ...assistantMessage,
          content: errorMessage,
        }),
        selectedArtifactId: null,
        updatedAt: Date.now(),
      };

      updateSession(activeSession.id, () => ({
        ...erroredSession,
      }));
      upsertSessionSummary(toChatSessionListItem(erroredSession));
      void persistStartedSession.then((didPersistStartedSession) =>
        didPersistStartedSession
          ? queueAppendChatSessionMessage(activeSession.id, {
              ...assistantMessage,
              content: errorMessage,
            }, {
              updatedAt: erroredSession.updatedAt,
            })
          : queueSaveChatSession(erroredSession),
      );
    } finally {
      streamAbortRef.current = null;
      streamProgressAtRef.current = null;
      setStreamProgressAt(null);
      setIsLoading(false);
    }
  }

  sendMessageRef.current = sendMessage;

  async function handlePlanSave(draft: LearningPlanDraft) {
    try {
      setPlanFeedback('');
      await savePlan(draft);
      setIsPlanComposerOpen(false);
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '学习计划保存失败。');
      throw error;
    }
  }

  async function handlePlanDelete() {
    if (!currentPlan) {
      return;
    }

    const confirmed = window.confirm(
      `确定要删除学习计划「${currentPlan.title}」吗？相关阶段、测评和进度记录会一起删除。`,
    );
    if (!confirmed) {
      return;
    }

    try {
      setPlanFeedback('');
      await deletePlan(currentPlan.id);
      setIsAssessmentOpen(false);
      setActiveAssessment(null);
      setActiveAssessmentAttempt(null);
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '学习计划删除失败。');
    }
  }

  async function handleStageStart(stageId: string) {
    if (!currentPlan) {
      return;
    }

    try {
      setPlanFeedback('');
      const nextPlan = await startStage(currentPlan.id, stageId);
      const nextStage = nextPlan?.stages.find((item) => item.id === stageId) ?? null;
      const restoredStageSession = findStudentTutorRestoredSession(
        sessionSummaries,
        {
          currentStage: nextStage,
          launchAction: 'current-stage',
          requestedSessionId: null,
          topic: null,
        },
      );

      if (restoredStageSession) {
        setActiveSessionId(restoredStageSession.id);
        setIsArtifactPanelOpen(false);
        return;
      }

      if (nextPlan && nextStage) {
        await sendMessage({
          displayContent: getStageKickoffDisplayLabel('开始', nextStage, studentTheme),
          requestContent: buildLearningStageKickoffPrompt(nextPlan.title, nextStage),
        });
      }
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '阶段开始失败。');
    }
  }

  async function handleStageKickoff(stageId: string) {
    if (!currentPlan) {
      return;
    }

    const stage = currentPlan.stages.find((item) => item.id === stageId) ?? null;
    if (!stage) {
      setPlanFeedback('当前阶段不存在。');
      return;
    }

    try {
      setPlanFeedback('');
      const restoredStageSession = findStudentTutorRestoredSession(
        sessionSummaries,
        {
          currentStage: stage,
          launchAction: 'current-stage',
          requestedSessionId: null,
          topic: null,
        },
      );

      if (restoredStageSession) {
        setActiveSessionId(restoredStageSession.id);
        setIsArtifactPanelOpen(false);
        return;
      }

      await sendMessage(
        {
          displayContent:
            stage.status === 'in_progress'
              ? getStageKickoffDisplayLabel('继续', stage, studentTheme)
              : getStageKickoffDisplayLabel('开始', stage, studentTheme),
          requestContent: buildLearningStageKickoffPrompt(currentPlan.title, stage, {
            isResume: stage.status === 'in_progress',
          }),
        },
      );
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '进入阶段导学失败。');
    }
  }

  async function handleStageQuickCheck(stageId: string) {
    if (!currentPlan) {
      return;
    }

    const stage = currentPlan.stages.find((item) => item.id === stageId) ?? null;
    if (!stage) {
      setPlanFeedback('当前阶段不存在。');
      return;
    }

    try {
      setPlanFeedback('');
      const nextPlan =
        stage.status === 'available'
          ? (await startStage(currentPlan.id, stageId)) ?? currentPlan
          : currentPlan;
      const nextStage = nextPlan.stages.find((item) => item.id === stageId) ?? stage;

      await sendMessage({
        displayContent: '来一道快速自检题',
        requestContent: buildLearningStageQuickCheckPrompt(nextPlan.title, nextStage),
      });
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '快速自检启动失败。');
    }
  }

  async function handleAssessmentGenerate(stageId: string) {
    if (!currentPlan) {
      return;
    }

    try {
      setPlanFeedback('');
      const stage = currentPlan.stages.find((item) => item.id === stageId) ?? null;
      const assessment = await generateAssessment(currentPlan.id, stageId);
      setActiveAssessment(assessment);
      setActiveAssessmentAttempt(stage?.latestAttempt ?? null);
      setIsAssessmentOpen(true);
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '阶段测评生成失败。');
    }
  }

  function handleAssessmentOpen(stageId: string) {
    if (!currentPlan) {
      return;
    }

    const stage = currentPlan.stages.find((item) => item.id === stageId) ?? null;
    if (!stage?.latestAssessment) {
      setPlanFeedback('当前阶段还没有可继续的测评，请先生成阶段测评。');
      return;
    }

    setPlanFeedback('');
    setActiveAssessment(stage.latestAssessment);
    setActiveAssessmentAttempt(stage.latestAttempt ?? null);
    setIsAssessmentOpen(true);
  }

  async function handleAssessmentSubmit(
    assessmentId: string,
    answers: Record<string, string>,
  ) {
    if (!currentPlan || !activeAssessment) {
      throw new Error('当前没有可提交的阶段测评。');
    }

    const attempt = await submitAssessment(
      currentPlan.id,
      activeAssessment.stageId,
      assessmentId,
      answers,
    );
    setActiveAssessmentAttempt(attempt);

    return attempt;
  }

  async function handleStageAdvance(stageId: string) {
    if (!currentPlan) {
      return;
    }

    try {
      setPlanFeedback('');
      await advanceStage(currentPlan.id, stageId);
      await reloadLearningMemory();
      setIsAssessmentOpen(false);
      setActiveAssessment(null);
      setActiveAssessmentAttempt(null);
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '阶段推进失败。');
    }
  }

  async function handleStageProgressRefresh(stageId: string) {
    if (!currentPlan || !activeSession) {
      return;
    }

    try {
      setPlanFeedback('');
      await refreshStageProgress(
        currentPlan.id,
        stageId,
        activeSession.messages.map(({ content: messageContent, role }) => ({
          content: messageContent,
          role,
        })),
      );
    } catch (error) {
      setPlanFeedback(error instanceof Error ? error.message : '阶段进度刷新失败。');
    }
  }

  useEffect(() => {
    if (
      !initialLaunchRequest ||
      !activeSession ||
      isLoading ||
      isSessionLoading ||
      initialLaunchHandledRef.current === initialLaunchRequest.id
    ) {
      return;
    }

    if (
      initialLaunchRequest.startFresh &&
      activeSession.messages.length > 1 &&
      initialLaunchFreshStartedRef.current !== initialLaunchRequest.id
    ) {
      initialLaunchFreshStartedRef.current = initialLaunchRequest.id;
      handleNewConversationRef.current();
      return;
    }

    initialLaunchHandledRef.current = initialLaunchRequest.id;
    void sendMessageRef.current(initialLaunchRequest.input);
  }, [
    activeSession,
    initialLaunchRequest,
    isLoading,
    isSessionLoading,
  ]);

  return (
    <div
      className={[
        'isolate flex overflow-hidden text-[var(--claude-text-100)]',
        shellClass,
        heightMode === 'fill' ? 'h-full' : 'h-screen',
      ].join(' ')}
    >
      <WorkspaceSidebar
        activeSessionId={activeSessionId}
        currentUser={currentUser}
        disabled={isLoading || isSessionLoading}
        experienceVariant={experienceVariant}
        isOpen={isSidebarOpen}
        isMemoryRefreshing={isMemoryRefreshing}
        learningMemory={learningMemory}
        learningPlanFeedback={planFeedback}
        learningPlan={currentPlan}
        memoryDisabled={isLoading || isSessionLoading || !isMemoryReady}
        planBusyStartedAt={planBusyStartedAt}
        planBusyTask={planBusyTask}
        planDisabled={isLoading || isSessionLoading || isPlanBusy || !isPlanReady}
        onLearningPlanAdvance={handleStageAdvance}
        onLearningPlanAssessment={handleAssessmentGenerate}
        onLearningPlanKickoff={handleStageKickoff}
        onLearningPlanDelete={handlePlanDelete}
        onLearningMemoryClear={clearLearningMemory}
        onLearningPlanCreate={() => setIsPlanComposerOpen(true)}
        onLearningPlanOpenAssessment={handleAssessmentOpen}
        onLearningPlanQuickCheck={handleStageQuickCheck}
        onLearningPlanRefreshProgress={handleStageProgressRefresh}
        onLearningPlanStart={handleStageStart}
        onSessionDelete={handleSessionDelete}
        onSessionPinToggle={handleSessionPinToggle}
        onSessionRename={handleSessionRename}
        onNewConversation={handleNewConversation}
        onSessionSelect={handleSessionSelect}
        studentTheme={isStudentExperience ? studentTheme : undefined}
        onToggle={() => setIsSidebarOpen((current) => !current)}
        sessions={sidebarSessions}
      />

      <section className="relative z-0 flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <header
          className={`studio-header-shell border-b border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 transition-[padding] duration-200 sm:px-6 lg:px-8 ${
            isTopAreaCollapsed ? 'py-2.5' : 'py-3.5'
          }`}
        >
          <div
            className={`mx-auto flex w-full ${contentWidthClass} flex-col items-start justify-between gap-4 sm:flex-row sm:items-center`}
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
                {isStudentExperience
                  ? studentWorkspaceConfig.headerEyebrow
                  : 'AI Learning Studio'}
              </p>
              {isTopAreaCollapsed ? (
                <p className="mt-1 truncate text-sm font-semibold text-[var(--claude-text-100)] sm:text-base">
                  {compactTopSummary}
                </p>
              ) : (
                <h1 className="mt-1.5 text-xl font-semibold text-[var(--claude-text-100)] sm:text-2xl">
                  {isStudentExperience
                    ? studentWorkspaceConfig.headerTitle
                    : '交互式教学聊天工作台'}
                </h1>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="lg:hidden">
                <UserSessionControls
                  showStudioLink={false}
                  user={currentUser}
                />
              </div>
              <button
                className="claude-button-secondary hidden rounded-full px-4 py-2 text-sm lg:inline-flex"
                onClick={() => setIsArtifactPanelOpen((current) => !current)}
                type="button"
              >
                {isStudentExperience
                  ? isArtifactPanelOpen
                    ? studentWorkspaceConfig.artifactToggleLabel.open
                    : studentWorkspaceConfig.artifactToggleLabel.closed
                  : isArtifactPanelOpen
                    ? '收起右侧画布'
                    : '展开右侧画布'}
              </button>
              <button
                aria-expanded={!isTopAreaCollapsed}
                className="claude-button-secondary rounded-full px-4 py-2 text-sm"
                onClick={() => setIsTopAreaCollapsed((current) => !current)}
                type="button"
              >
                {isTopAreaCollapsed ? '展开顶部' : '收起顶部'}
              </button>
            </div>
          </div>
          {!isTopAreaCollapsed &&
          (!isStudentExperience || studentWorkspaceConfig.showTeachingModeStatus) ? (
            <div className={`mx-auto mt-3 w-full ${contentWidthClass}`}>
              <TeachingModeStatus mode={activeTeachingMode} />
            </div>
          ) : null}
        </header>

        {!isTopAreaCollapsed && currentPlan?.status === 'active' && currentPlanStage ? (
          <div className="studio-plan-strip border-b border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3 sm:px-6 lg:px-8">
            <div className={`mx-auto flex w-full ${contentWidthClass} flex-wrap items-center justify-between gap-3`}>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--claude-accent)]">
                  {isStudentExperience && studentTheme === 'junior' ? '当前这一关' : '当前计划'}
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--claude-text-100)]">
                  {currentPlan.title} ·{' '}
                  {formatStudentTutorStageLabel(studentTheme, currentPlanStage.stageIndex)}{' '}
                  {currentPlanStage.title}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentPlanStage.objectives.map((objective) => (
                  <span
                    className="claude-pill inline-flex rounded-full px-3 py-1.5 text-xs"
                    key={objective.id}
                  >
                    {objective.title}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {!isTopAreaCollapsed &&
        (!isStudentExperience || studentWorkspaceConfig.showMobilePromptStrip) ? (
          <div className="studio-mobile-prompt-strip border-b border-[color:var(--claude-border)] px-4 py-3 lg:hidden">
            <div className={`studio-prompt-scroller mx-auto flex w-full ${contentWidthClass} gap-2 overflow-x-auto pb-1`}>
              {mobilePrompts.map((prompt) => (
                <button
                  className="studio-mobile-prompt claude-button-secondary shrink-0 rounded-full px-4 py-2 text-sm"
                  disabled={isLoading || isSessionLoading || !activeSession}
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  type="button"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 flex-col">
            <MessageList
              contentWidthClass={contentWidthClass}
              followUpDisabled={isLoading || isSessionLoading || !activeSession}
              isArtifactPanelOpen={isArtifactPanelOpen}
              messages={messages}
              onArtifactPanelToggle={handleArtifactPanelToggle}
              onArtifactSelect={selectArtifact}
              onFollowUpSelect={sendMessage}
              onSelectionFollowUp={handleSelectionFollowUp}
              selectedArtifactId={selectedArtifactId}
              studentTheme={isStudentExperience ? studentTheme : undefined}
            />
            {isLoading && streamProgressAt !== null ? (
              <div className={`mx-auto w-full ${contentWidthClass} px-4 sm:px-6 lg:px-8`}>
                <LongTaskProgressNotice
                  onCancel={handleStreamCancel}
                  startedAt={streamProgressAt}
                  task="chat_stream"
                />
              </div>
            ) : null}
            <InputArea
              contentWidthClass={contentWidthClass}
              disabled={isLoading || isSessionLoading || !activeSession}
              onSend={sendMessage}
              studentTheme={isStudentExperience ? studentTheme : undefined}
              onTeachingModeChange={handleTeachingModeChange}
              teachingMode={activeTeachingMode}
            />
          </div>
          <ArtifactPanel
            artifact={selectedArtifact}
            isOpen={isArtifactPanelOpen}
            onToggle={() => setIsArtifactPanelOpen((current) => !current)}
          />
        </div>
      </section>

      {isPlanComposerOpen ? (
        <LearningPlanComposerDialog
          busyStartedAt={planBusyStartedAt}
          busyTask={planBusyTask}
          canCreateCustomPlan
          initialGradeLevel={currentUser.gradeLevel}
          initialGoal={currentUser.goalContext}
          initialMathStage={currentUser.mathStage}
          isBusy={isPlanBusy}
          isOpen
          onClose={() => setIsPlanComposerOpen(false)}
          onGenerate={generatePlan}
          onSave={handlePlanSave}
        />
      ) : null}

      {isAssessmentOpen && activeAssessment ? (
        <StageAssessmentDialog
          assessment={activeAssessment}
          attempt={activeAssessmentAttempt}
          busyStartedAt={planBusyStartedAt}
          busyTask={planBusyTask}
          isBusy={isPlanBusy}
          isOpen
          key={`${activeAssessment.id}-${activeAssessmentAttempt?.id ?? 'draft'}`}
          onAdvance={handleStageAdvance}
          onClose={() => setIsAssessmentOpen(false)}
          onSubmit={handleAssessmentSubmit}
        />
      ) : null}
    </div>
  );
}
