export type MarkdownDetailsSegment =
  | { type: 'markdown'; content: string }
  | { type: 'details'; body: string; open: boolean; summary: string };

const DETAILS_OPEN_TAG = /<details\b([^>]*)>/gi;
const DETAILS_CLOSE_TAG = '</details>';
const SUMMARY_TAG = /<summary\b[^>]*>([\s\S]*?)<\/summary>/i;

function pushMarkdown(segments: MarkdownDetailsSegment[], content: string) {
  if (!content) {
    return;
  }

  const previous = segments[segments.length - 1];
  if (previous?.type === 'markdown') {
    previous.content += content;
    return;
  }

  segments.push({ type: 'markdown', content });
}

export function parseMarkdownDetails(content: string): MarkdownDetailsSegment[] {
  const segments: MarkdownDetailsSegment[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  DETAILS_OPEN_TAG.lastIndex = 0;

  while ((match = DETAILS_OPEN_TAG.exec(content)) !== null) {
    const blockStart = match.index;
    const blockContentStart = DETAILS_OPEN_TAG.lastIndex;
    const blockEnd = content.indexOf(DETAILS_CLOSE_TAG, blockContentStart);

    if (blockEnd === -1) {
      pushMarkdown(segments, content.slice(cursor));
      cursor = content.length;
      break;
    }

    pushMarkdown(segments, content.slice(cursor, blockStart));

    const inner = content.slice(blockContentStart, blockEnd);
    const summaryMatch = inner.match(SUMMARY_TAG);

    if (!summaryMatch || summaryMatch.index === undefined || inner.slice(0, summaryMatch.index).trim()) {
      pushMarkdown(
        segments,
        content.slice(blockStart, blockEnd + DETAILS_CLOSE_TAG.length),
      );
      cursor = blockEnd + DETAILS_CLOSE_TAG.length;
      DETAILS_OPEN_TAG.lastIndex = cursor;
      continue;
    }

    const summaryEnd = summaryMatch.index + summaryMatch[0].length;
    segments.push({
      type: 'details',
      body: inner.slice(summaryEnd).trim(),
      open: /\bopen\b/i.test(match[1] ?? ''),
      summary: summaryMatch[1].trim(),
    });

    cursor = blockEnd + DETAILS_CLOSE_TAG.length;
    DETAILS_OPEN_TAG.lastIndex = cursor;
  }

  if (cursor < content.length) {
    pushMarkdown(segments, content.slice(cursor));
  }

  return segments;
}
