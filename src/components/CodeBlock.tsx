'use client';

import { useEffect, useRef, useState } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-bash';
import 'prismjs/themes/prism.css';

// Prism auto-highlights on load, which can mutate SSR markup before hydration completes.
Prism.manual = true;

interface CodeBlockProps {
  code: string;
  language?: string;
}

function normalizeLanguage(language: string) {
  if (language === 'interactive-html' || language === 'html') {
    return 'markup';
  }

  return language;
}

export default function CodeBlock({ code, language = 'javascript' }: CodeBlockProps) {
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const prismLanguage = normalizeLanguage(language);
  const preClassName = `!m-0 !overflow-x-auto !bg-transparent !p-4 language-${prismLanguage}`;

  useEffect(() => {
    if (ref.current) {
      Prism.highlightElement(ref.current);
    }
  }, [code, prismLanguage]);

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
    <div className="relative my-4 overflow-hidden rounded-3xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-200)] shadow-[var(--claude-shadow)]">
      <div className="flex items-center justify-between border-b border-[color:var(--claude-border)] px-4 py-3 text-xs text-[var(--claude-text-300)]">
        <span className="font-medium uppercase tracking-[0.24em] text-[var(--claude-text-500)]">
          {language}
        </span>
        <button
          className="claude-button-secondary rounded-full px-3 py-1 text-[11px]"
          onClick={handleCopy}
          type="button"
        >
          {copied ? '已复制' : '复制'}
        </button>
      </div>
      <div className="claude-accent-pill absolute right-4 top-3.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.22em]">
        {language}
      </div>
      <pre className={preClassName} tabIndex={0}>
        <code ref={ref} className={`language-${prismLanguage}`}>
          {code}
        </code>
      </pre>
    </div>
  );
}
