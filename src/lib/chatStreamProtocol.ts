import type { StructuredChatResponse } from './chatResponseProtocol';

export interface ChatStreamFinalMeta {
  attachmentSummary: string | null;
}

export type ChatStreamEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'text_replace'; content: string }
  | { type: 'final'; response: StructuredChatResponse; meta: ChatStreamFinalMeta };

export function encodeChatStreamEvent(event: ChatStreamEvent) {
  return `${JSON.stringify(event)}\n`;
}

export function parseChatStreamChunk(buffer: string) {
  const lines = buffer.split('\n');
  const pending = lines.pop() ?? '';
  const events: ChatStreamEvent[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    events.push(JSON.parse(trimmed) as ChatStreamEvent);
  }

  return {
    events,
    pending,
  };
}
