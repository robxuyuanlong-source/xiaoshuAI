'use client';

import ArtifactPreview from './ArtifactPreview';
import type { ChatArtifact } from '@/lib/chatArtifacts';

interface ArtifactPanelProps {
  artifact: ChatArtifact | null;
  isOpen: boolean;
  onToggle: () => void;
}

export default function ArtifactPanel({
  artifact,
  isOpen,
  onToggle,
}: ArtifactPanelProps) {
  if (!isOpen) {
    return (
      <aside className="relative z-20 hidden h-full shrink-0 border-l border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] lg:flex lg:w-[72px] lg:flex-col lg:items-center lg:justify-center lg:px-3">
        <button
          className="claude-button-secondary flex w-full flex-col items-center gap-3 rounded-[1.5rem] px-3 py-5 text-center text-xs font-semibold"
          onClick={onToggle}
          type="button"
        >
          <span className="text-lg leading-none">+</span>
          <span className="leading-5 text-[var(--claude-text-300)]">展开画布</span>
        </button>
      </aside>
    );
  }

  return (
    <aside className="relative z-20 hidden h-full shrink-0 border-l border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] lg:flex lg:w-[38%] lg:min-w-[320px] lg:max-w-[500px] lg:flex-col xl:w-[40%] xl:min-w-[360px] xl:max-w-[540px]">
      <div className="border-b border-[color:var(--claude-border)] px-6 py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
              Learning Canvas
            </p>
            <h2 className="mt-2 text-xl font-semibold text-[var(--claude-text-100)]">
              {artifact ? artifact.title : '等待交互演示'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {artifact ? (
              <span className="claude-accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                {artifact.isComplete ? '已同步' : '实时生成中'}
              </span>
            ) : null}
            <button
              className="claude-button-secondary rounded-full px-3 py-2 text-xs"
              onClick={onToggle}
              type="button"
            >
              收起
            </button>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
          {artifact
            ? artifact.kind === 'plantuml'
              ? '这是当前聚焦的图示视图。你可以在右侧单独查看结构关系，同时保留中间对话上下文。'
              : '这是当前聚焦的可运行教学画布。你可以在右侧单独操作它，同时保留中间对话上下文。'
            : '这里会承接当前对话里生成的图示或交互演示，方便你单独展开观察、操作和验证。'}
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-5">
        {artifact ? (
          <div className="claude-card rounded-[2rem] p-3">
            <ArtifactPreview
              artifact={artifact}
              className="min-h-[480px] w-full rounded-[1.4rem]"
              minHeight={480}
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="w-full rounded-[2rem] border border-dashed border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-8 text-center shadow-[var(--claude-shadow)]">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-lg border border-[color:var(--claude-border-strong)] bg-[var(--claude-accent-soft)] text-2xl text-[var(--claude-accent)]">
                {'</>'}
              </div>
              <p className="mt-5 text-base font-medium text-[var(--claude-text-100)]">
                图示会在这里展开
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                当对话里生成结构图或交互演示时，你可以把它固定到右侧，边看讲解边对照观察。
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
