'use client';

import HtmlRenderer from '@/lib/htmlRenderer';
import type { ChatArtifact } from '@/lib/chatArtifacts';

interface ArtifactPreviewProps {
  artifact: ChatArtifact;
  className?: string;
  minHeight?: number;
}

export default function ArtifactPreview({
  artifact,
  className = '',
  minHeight = 320,
}: ArtifactPreviewProps) {
  const sharedClassName = [
    'overflow-hidden rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)]',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (!artifact.isComplete) {
    return (
      <div className={`${sharedClassName} relative isolate`}>
        <div className="absolute inset-0 bg-[var(--claude-bg-100)]" />
        <div className="artifact-shimmer absolute inset-y-0 left-[-42%] w-[42%]" />
        <div className="relative z-10 flex h-full items-center justify-center">
          <span className="claude-accent-pill rounded-full px-4 py-2 text-xs font-semibold tracking-[0.22em]">
            {artifact.kind === 'plantuml' ? '图示生成中' : '交互画布生成中'}
          </span>
        </div>
      </div>
    );
  }

  if (artifact.kind === 'plantuml') {
    const diagramUrl = `/api/plantuml?format=svg&code=${encodeURIComponent(artifact.code)}`;

    return (
      <div className={sharedClassName}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={artifact.title}
          className="block w-full bg-white"
          src={diagramUrl}
        />
      </div>
    );
  }

  return (
    <HtmlRenderer
      className={sharedClassName}
      html={artifact.html}
      minHeight={minHeight}
      title={artifact.title}
    />
  );
}
