'use client';

import { useEffect, useRef } from 'react';
import Message from './Message';
import type { ChatMessage } from '@/lib/chatArtifacts';
import type { ChatAnswerAreaSubmission } from '@/lib/chatAnswerArea';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';

interface MessageListProps {
  contentWidthClass?: string;
  followUpDisabled?: boolean;
  isArtifactPanelOpen?: boolean;
  messages: ChatMessage[];
  onArtifactPanelToggle?: (artifactId: string) => void;
  onArtifactSelect?: (artifactId: string) => void;
  onFollowUpSelect?: (question: string | ChatAnswerAreaSubmission) => void;
  onSelectionFollowUp?: (selectedText: string) => void;
  selectedArtifactId?: string | null;
  studentTheme?: StudentAgeTheme;
}

export default function MessageList({
  contentWidthClass = 'max-w-4xl',
  followUpDisabled,
  isArtifactPanelOpen,
  messages,
  onArtifactPanelToggle,
  onArtifactSelect,
  onFollowUpSelect,
  onSelectionFollowUp,
  selectedArtifactId,
  studentTheme,
}: MessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const showJuniorDecor = studentTheme === 'junior';

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;

    if (!scrollContainer) {
      return;
    }

    scrollContainer.scrollTo({
      behavior: 'smooth',
      top: scrollContainer.scrollHeight,
    });
  }, [messages]);

  return (
    <div
      className="studio-message-scroll flex-1 overflow-y-auto px-4 pb-6 pt-5 sm:px-6 lg:px-8"
      ref={scrollContainerRef}
    >
      {showJuniorDecor ? (
        <>
          <div aria-hidden="true" className="student-junior-side-decor student-junior-side-decor-left">
            <span className="student-junior-side-cloud" />
            <span className="student-junior-side-star student-junior-side-star-a" />
            <span className="student-junior-side-star student-junior-side-star-b" />
            <span className="student-junior-side-path" />
          </div>
          <div aria-hidden="true" className="student-junior-side-decor student-junior-side-decor-right">
            <span className="student-junior-side-cloud" />
            <span className="student-junior-side-star student-junior-side-star-c" />
            <span className="student-junior-side-star student-junior-side-star-d" />
            <span className="student-junior-side-leaf student-junior-side-leaf-a" />
            <span className="student-junior-side-leaf student-junior-side-leaf-b" />
          </div>
        </>
      ) : null}
      <div
        className={`studio-message-column mx-auto flex w-full ${contentWidthClass} flex-col gap-4`}
      >
        {messages.map((message) => (
          <Message
            followUpDisabled={followUpDisabled}
            isArtifactPanelOpen={isArtifactPanelOpen}
            key={message.id}
            message={message}
            onArtifactPanelToggle={onArtifactPanelToggle}
            onArtifactSelect={onArtifactSelect}
            onFollowUpSelect={onFollowUpSelect}
            onSelectionFollowUp={onSelectionFollowUp}
            selectedArtifactId={selectedArtifactId}
            studentTheme={studentTheme}
          />
        ))}
      </div>
    </div>
  );
}
