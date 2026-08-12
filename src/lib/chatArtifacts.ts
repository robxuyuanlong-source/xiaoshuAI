import { parseStructuredChatResponse } from './chatResponseProtocol';
import type { ChatAnswerArea } from './chatAnswerArea';
import type { ChatMessageStructuredData } from './chatMessageMetadata';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  structuredData?: ChatMessageStructuredData | null;
}

export type ArtifactKind = 'html' | 'plantuml';

interface BaseArtifact {
  id: string;
  isComplete: boolean;
  kind: ArtifactKind;
  messageId: string;
  title: string;
}

export interface HtmlArtifact extends BaseArtifact {
  html: string;
  kind: 'html';
}

export interface PlantUmlArtifact extends BaseArtifact {
  code: string;
  kind: 'plantuml';
}

export type ChatArtifact = HtmlArtifact | PlantUmlArtifact;

export type ChatSegment =
  | { type: 'text'; content: string }
  | { type: 'answerArea'; answerArea: ChatAnswerArea; isComplete: boolean }
  | { type: 'code'; language: string; code: string; isComplete: boolean }
  | { type: 'artifact'; artifact: ChatArtifact }
  | { type: 'followups'; questions: string[]; isComplete: boolean };

export function parseMessageContent(message: ChatMessage): ChatSegment[] {
  return parseStructuredChatResponse(message).segments;
}

export function getArtifacts(messages: ChatMessage[]) {
  return messages.flatMap((message) => parseStructuredChatResponse(message).artifacts);
}
