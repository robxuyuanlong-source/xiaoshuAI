'use client';

import { useEffect, useMemo, useState } from 'react';
import { isPlantUmlLanguage } from '@/lib/plantUmlLanguage';

interface PlantUmlBlockProps {
  code: string;
  isComplete: boolean;
  language?: string;
}

export default function PlantUmlBlock({
  code,
  isComplete,
  language = 'plantuml',
}: PlantUmlBlockProps) {
  const [copied, setCopied] = useState(false);
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const diagramUrl = useMemo(() => {
    if (!isComplete || !isPlantUmlLanguage(language)) {
      return null;
    }

    return `/api/plantuml?format=svg&code=${encodeURIComponent(code)}`;
  }, [code, isComplete, language]);
  const previewFailed = !!diagramUrl && failedPreviewUrl === diagramUrl;

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
  }

  return (
    <section className="my-4 overflow-hidden rounded-3xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] shadow-[var(--claude-shadow)]">
      <div className="flex items-center justify-between gap-3 border-b border-[color:var(--claude-border)] px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-[var(--claude-text-500)]">
            PlantUML
          </p>
          <p className="mt-1 text-xs text-[var(--claude-text-500)]">
            {isComplete ? '已生成结构图预览' : '图示代码生成中'}
          </p>
        </div>
        <button
          className="claude-button-secondary rounded-full px-3 py-1 text-[11px]"
          onClick={handleCopy}
          type="button"
        >
          {copied ? '已复制' : '复制源码'}
        </button>
      </div>

      <div className="p-4">
        <div className="overflow-hidden rounded-[1.4rem] border border-[color:var(--claude-border)] bg-white">
          {!isComplete ? (
            <div className="flex min-h-[260px] items-center justify-center bg-[var(--claude-bg-100)]">
              <span className="claude-accent-pill rounded-full px-4 py-2 text-xs font-semibold tracking-[0.22em]">
                PlantUML 生成中
              </span>
            </div>
          ) : previewFailed || !diagramUrl ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
              <p className="text-base font-medium text-[var(--claude-text-100)]">
                PlantUML 预览暂时不可用
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                你仍然可以展开下方源码，复制后继续编辑或手动渲染。
              </p>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt="PlantUML diagram preview"
              className="block w-full bg-white"
              onError={() => setFailedPreviewUrl(diagramUrl)}
              src={diagramUrl}
            />
          )}
        </div>

        <details className="mt-4 rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-[var(--claude-text-300)]">
            查看 PlantUML 源码
          </summary>
          <pre className="mt-3 overflow-x-auto rounded-[1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 text-sm leading-7 text-[var(--claude-text-100)]">
            <code>{code}</code>
          </pre>
        </details>
      </div>
    </section>
  );
}
