'use client';

import { useEffect, useRef, useState } from 'react';
import ArtifactPreview from './ArtifactPreview';
import ChatAnswerAreaCard from './ChatAnswerAreaCard';
import CodeBlock from './CodeBlock';
import MarkdownContent from './MarkdownContent';
import type { ChatMessage } from '@/lib/chatArtifacts';
import {
  stripInternalAnswerAreaSubmissionInstructions,
  type ChatAnswerAreaSubmission,
} from '@/lib/chatAnswerArea';
import { parseStructuredChatResponse } from '@/lib/chatResponseProtocol';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';

interface SelectionAction {
  left: number;
  text: string;
  top: number;
}

interface MessageProps {
  followUpDisabled?: boolean;
  isArtifactPanelOpen?: boolean;
  message: ChatMessage;
  onArtifactPanelToggle?: (artifactId: string) => void;
  onArtifactSelect?: (artifactId: string) => void;
  onFollowUpSelect?: (question: string | ChatAnswerAreaSubmission) => void;
  onSelectionFollowUp?: (selectedText: string) => void;
  selectedArtifactId?: string | null;
  studentTheme?: StudentAgeTheme;
}

function TextBlock({ content }: { content: string }) {
  return <MarkdownContent content={content} />;
}

export default function Message({
  followUpDisabled,
  isArtifactPanelOpen,
  message,
  onArtifactPanelToggle,
  onArtifactSelect,
  onFollowUpSelect,
  onSelectionFollowUp,
  selectedArtifactId,
  studentTheme,
}: MessageProps) {
  const articleRef = useRef<HTMLElement>(null);
  const [selectionAction, setSelectionAction] = useState<SelectionAction | null>(null);
  const isUser = message.role === 'user';
  const displayMessage = {
    ...message,
    content:
      studentTheme === 'junior' && isUser
        ? formatJuniorTutorCopy(
            stripInternalAnswerAreaSubmissionInstructions(message.content),
          )
        : isUser
          ? stripInternalAnswerAreaSubmissionInstructions(message.content)
          : message.content,
  };
  const { segments } = parseStructuredChatResponse(displayMessage);
  const visibleWarnings =
    message.structuredData?.warnings.filter(
      (warning) => warning.code !== 'incomplete_followups',
    ) ?? [];

  useEffect(() => {
    if (isUser) {
      return;
    }

    function clearSelectionAction() {
      setSelectionAction(null);
    }

    function updateSelectionAction() {
      const selection = window.getSelection();
      const article = articleRef.current;

      if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !article) {
        setSelectionAction(null);
        return;
      }

      const range = selection.getRangeAt(0);
      if (!article.contains(range.commonAncestorContainer)) {
        setSelectionAction(null);
        return;
      }

      const text = selection.toString().replace(/\s+/g, ' ').trim();
      if (!text) {
        setSelectionAction(null);
        return;
      }

      const baseRect = range.getBoundingClientRect();
      const fallbackRect = range.getClientRects()[0];
      const rect = baseRect.width || baseRect.height ? baseRect : fallbackRect;

      if (!rect) {
        setSelectionAction(null);
        return;
      }

      setSelectionAction({
        left: Math.min(
          window.innerWidth - 172,
          Math.max(16, rect.left + rect.width / 2 - 68),
        ),
        text,
        top: Math.max(16, rect.top - 50),
      });
    }

    function scheduleSelectionUpdate() {
      window.requestAnimationFrame(updateSelectionAction);
    }

    document.addEventListener('pointerup', scheduleSelectionUpdate);
    document.addEventListener('keyup', scheduleSelectionUpdate);
    window.addEventListener('scroll', clearSelectionAction, true);
    window.addEventListener('resize', clearSelectionAction);

    return () => {
      document.removeEventListener('pointerup', scheduleSelectionUpdate);
      document.removeEventListener('keyup', scheduleSelectionUpdate);
      window.removeEventListener('scroll', clearSelectionAction, true);
      window.removeEventListener('resize', clearSelectionAction);
    };
  }, [isUser, message.id]);

  function handleSelectionFollowUp() {
    if (!selectionAction || !onSelectionFollowUp) {
      return;
    }

    onSelectionFollowUp(selectionAction.text);
    setSelectionAction(null);
    window.getSelection()?.removeAllRanges();
  }

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <article
        ref={articleRef}
        className={[
          'message-bubble tutor-message-bubble rounded-[2rem] border px-5 py-4 text-[16px] leading-8 sm:px-6',
          isUser ? 'max-w-[360px]' : 'w-full',
          isUser
            ? 'message-bubble-user border-[color:var(--claude-border)] bg-[var(--claude-bg-300)] text-[var(--claude-text-100)] shadow-[var(--claude-shadow)]'
            : 'message-bubble-assistant border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] text-[var(--claude-text-100)] shadow-[var(--claude-shadow)]',
        ].join(' ')}
      >
        <div className="mb-3 flex items-center gap-3">
          <span className="claude-pill inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em]">
            {isUser ? 'You' : 'Tutor'}
          </span>
        </div>

        <div className="space-y-4">
          {!isUser && message.structuredData?.attachmentSummary ? (
            <section className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                附件处理结果
              </p>
              <div className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                <MarkdownContent content={message.structuredData.attachmentSummary} />
              </div>
            </section>
          ) : null}

          {!isUser && visibleWarnings.length > 0 ? (
            <section className="rounded-lg border border-[color:var(--ui-warning-border)] bg-[var(--ui-warning-bg)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ui-warning-text)]">
                系统提示
              </p>
              <ul className="mt-2 space-y-2 text-sm leading-6 text-[var(--ui-warning-text)]">
                {visibleWarnings.map((warning) => (
                  <li key={`${warning.code}-${warning.message}`}>• {warning.message}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {segments.map((segment, index) => {
            if (segment.type === 'text') {
              if (!segment.content.trim()) {
                return null;
              }

              return <TextBlock content={segment.content} key={`${message.id}-text-${index}`} />;
            }

            if (segment.type === 'code') {
              return (
                <CodeBlock
                  code={segment.code}
                  key={`${message.id}-code-${index}`}
                  language={segment.language}
                />
              );
            }

            if (segment.type === 'answerArea') {
              if (!segment.isComplete) {
                return null;
              }

              return (
                <ChatAnswerAreaCard
                  answerArea={segment.answerArea}
                  disabled={followUpDisabled}
                  key={`${message.id}-answer-area-${index}`}
                  onSubmit={onFollowUpSelect}
                />
              );
            }

            if (segment.type === 'followups') {
              if (!segment.isComplete || segment.questions.length === 0) {
                return null;
              }

              return (
                <section
                  className="tutor-followups-card rounded-[1.6rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-5"
                  key={`${message.id}-followups-${index}`}
                >
                  <p className="text-base font-semibold text-[var(--claude-text-100)]">
                    下一步可以继续：
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {segment.questions.map((question) => (
                      <button
                        className="claude-button-secondary rounded-[1.1rem] px-4 py-3 text-left text-sm leading-6 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={followUpDisabled}
                        key={question}
                        onClick={() => onFollowUpSelect?.(question)}
                        type="button"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </section>
              );
            }

            const { artifact } = segment;
            const isSelected = selectedArtifactId === artifact.id;
            const dockButtonLabel =
              isSelected && isArtifactPanelOpen ? '收起右侧' : '移到右侧';

            return (
              <section
                className={[
                  'overflow-hidden rounded-[1.6rem] border bg-[var(--claude-bg-200)]',
                  isSelected
                    ? 'border-[color:var(--claude-border-strong)]'
                    : 'border-[color:var(--claude-border)]',
                ].join(' ')}
                key={artifact.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--claude-border)] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                      {artifact.title}
                    </p>
                    <p className="mt-1 text-xs text-[var(--claude-text-500)]">
                      {artifact.kind === 'plantuml'
                        ? artifact.isComplete
                          ? 'PlantUML 图示已生成，可固定到右侧查看'
                          : 'PlantUML 图示生成中'
                        : artifact.isComplete
                          ? '交互式 HTML 已在中间区域可操作'
                          : '交互画布生成中，暂不展示源码'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isSelected ? (
                      <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                        当前画布
                      </span>
                    ) : (
                      <button
                        className="claude-button-secondary rounded-full px-3 py-1 text-xs"
                        onClick={() => onArtifactSelect?.(artifact.id)}
                        type="button"
                      >
                        设为当前
                      </button>
                    )}
                    <button
                      className="claude-button-secondary rounded-full px-3 py-1 text-xs"
                      onClick={() => onArtifactPanelToggle?.(artifact.id)}
                      type="button"
                    >
                      {dockButtonLabel}
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <ArtifactPreview
                    artifact={artifact}
                    className="min-h-[320px] w-full rounded-[1.2rem]"
                    minHeight={320}
                  />
                </div>
              </section>
            );
          })}
        </div>
      </article>

      {!isUser && selectionAction ? (
        <div
          className="fixed z-30"
          style={{
            left: `${selectionAction.left}px`,
            top: `${selectionAction.top}px`,
          }}
        >
          <button
            className="claude-button-secondary rounded-lg px-4 py-2 text-sm font-medium shadow-[var(--claude-shadow)] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={followUpDisabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleSelectionFollowUp}
            type="button"
          >
            追问这段
          </button>
        </div>
      ) : null}
    </div>
  );
}
