'use client';

import { useEffect, useRef, useState } from 'react';
import { normalizeInlineMathInHtml } from './htmlInlineMathFallback';

interface HtmlRendererProps {
  html: string;
  className?: string;
  minHeight?: number;
  title?: string;
}

const HEIGHT_MESSAGE_TYPE = 'html-renderer:height';

const BASE_DOCUMENT = `
  :root {
    color-scheme: light;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
      "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  }

  * {
    box-sizing: border-box;
  }

  html, body {
    margin: 0;
    min-height: 100%;
    background: #faf9f5;
    color: #141413;
  }

  body {
    padding: 20px;
    font-size: 16px;
    line-height: 1.8;
  }

  button, input, select, textarea {
    font: inherit;
  }

  pre, code {
    font-family: "JetBrains Mono", "Consolas", monospace;
  }

  a {
    color: #965d3b;
  }
`;

const EMBED_HELPER_STYLE = `
  html, body {
    overflow-x: hidden !important;
    overflow-y: hidden !important;
  }
`;

const HEIGHT_REPORT_SCRIPT = `
  <script>
    (() => {
      const messageType = '${HEIGHT_MESSAGE_TYPE}';

      const getHeight = () => {
        const body = document.body;
        const root = document.documentElement;

        return Math.max(
          body ? body.scrollHeight : 0,
          body ? body.offsetHeight : 0,
          root ? root.scrollHeight : 0,
          root ? root.offsetHeight : 0
        );
      };

      const postHeight = () => {
        window.parent.postMessage(
          {
            type: messageType,
            height: getHeight(),
          },
          '*'
        );
      };

      let frame = 0;
      const schedulePostHeight = () => {
        if (frame) {
          window.cancelAnimationFrame(frame);
        }

        frame = window.requestAnimationFrame(() => {
          frame = 0;
          postHeight();
        });
      };

      window.addEventListener('load', schedulePostHeight);
      window.addEventListener('resize', schedulePostHeight);

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(schedulePostHeight).catch(() => {});
      }

      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(() => schedulePostHeight());
        observer.observe(document.documentElement);
        if (document.body) {
          observer.observe(document.body);
        }
      }

      const mutationObserver = new MutationObserver(() => schedulePostHeight());
      mutationObserver.observe(document.documentElement, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });

      schedulePostHeight();
      window.setTimeout(schedulePostHeight, 120);
      window.setTimeout(schedulePostHeight, 480);
      window.setTimeout(schedulePostHeight, 1200);
    })();
  </script>
`;

function injectHelpers(documentHtml: string) {
  const styleTag = `<style>${EMBED_HELPER_STYLE}</style>`;

  if (/<\/head>/i.test(documentHtml)) {
    return documentHtml.replace(
      /<\/head>/i,
      `${styleTag}${HEIGHT_REPORT_SCRIPT}</head>`,
    );
  }

  if (/<body[\s>]/i.test(documentHtml)) {
    return documentHtml.replace(
      /<body([^>]*)>/i,
      `<body$1>${styleTag}${HEIGHT_REPORT_SCRIPT}`,
    );
  }

  return `${styleTag}${HEIGHT_REPORT_SCRIPT}${documentHtml}`;
}

function buildDocument(html: string) {
  const trimmed = normalizeInlineMathInHtml(html.trim());
  if (!trimmed) {
    return '<!DOCTYPE html><html lang="zh-CN"><body></body></html>';
  }

  const hasDocumentShell =
    /<!doctype html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);

  if (hasDocumentShell) {
    return injectHelpers(trimmed);
  }

  return `
    <!DOCTYPE html>
    <html lang="zh-CN">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>${BASE_DOCUMENT}${EMBED_HELPER_STYLE}</style>
        ${HEIGHT_REPORT_SCRIPT}
      </head>
      <body>${trimmed}</body>
    </html>
  `;
}

export default function HtmlRenderer({
  html,
  className = '',
  minHeight = 320,
  title = 'Interactive HTML preview',
}: HtmlRendererProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [frameState, setFrameState] = useState({
    height: minHeight,
    html,
  });

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) {
        return;
      }

      const data = event.data;
      if (!data || typeof data !== 'object') {
        return;
      }

      if (data.type !== HEIGHT_MESSAGE_TYPE || typeof data.height !== 'number') {
        return;
      }

      setFrameState({
        height: Math.max(minHeight, Math.ceil(data.height)),
        html,
      });
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [html, minHeight]);

  const frameHeight =
    frameState.html === html ? frameState.height : minHeight;

  return (
    <iframe
      className={className}
      ref={frameRef}
      sandbox="allow-forms allow-modals allow-scripts"
      scrolling="no"
      srcDoc={buildDocument(html)}
      style={{ height: `${frameHeight}px` }}
      title={title}
    />
  );
}
