'use client';

import { Fragment, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { parseMarkdownDetails } from '@/lib/markdownDetails';

interface MarkdownContentProps {
  className?: string;
  content: string;
  inline?: boolean;
}

function renderMarkdown(content: string, options?: { inline?: boolean }) {
  const normalized = content.trim();
  if (!normalized) {
    return null;
  }

  const components: Components = {
    a: ({ ...props }) => (
      <a
        {...props}
        rel="noreferrer"
        target="_blank"
      />
    ),
    code: ({ className, children, ...props }) => {
      if (className) {
        return (
          <code className={className} {...props}>
            {children}
          </code>
        );
      }

      return (
        <code {...props}>
          {children}
        </code>
      );
    },
    ...(options?.inline
      ? {
          p: ({ children }: { children?: ReactNode }) => <>{children}</>,
        }
      : {}),
    table: ({ children }) => (
      <div className="overflow-x-auto">
        <table>{children}</table>
      </div>
    ),
  };

  return (
    <ReactMarkdown
      components={components}
      rehypePlugins={[rehypeKatex]}
      remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
    >
      {normalized}
    </ReactMarkdown>
  );
}

function renderMarkdownSegments(content: string, keyPrefix: string): ReactNode[] {
  return parseMarkdownDetails(content).flatMap((segment, index) => {
    const key = `${keyPrefix}-${index}`;

    if (segment.type === 'markdown') {
      const markdown = renderMarkdown(segment.content);
      return markdown ? [<Fragment key={key}>{markdown}</Fragment>] : [];
    }

    return [
      <details
        className="markdown-details"
        key={key}
        open={segment.open}
      >
        <summary className="markdown-details-summary">
          {renderMarkdown(segment.summary, { inline: true })}
        </summary>
        <div className="markdown-details-body">
          {renderMarkdownSegments(segment.body, `${key}-body`)}
        </div>
      </details>,
    ];
  });
}

export default function MarkdownContent({
  className,
  content,
  inline,
}: MarkdownContentProps) {
  if (inline) {
    return (
      <span className={['markdown-content markdown-content-inline', className].filter(Boolean).join(' ')}>
        {renderMarkdown(content, { inline: true })}
      </span>
    );
  }

  return (
    <div className={['markdown-content', className].filter(Boolean).join(' ')}>
      {renderMarkdownSegments(content, 'markdown')}
    </div>
  );
}
