import type {
  ChatArtifact,
  ChatMessage,
  ChatSegment,
  HtmlArtifact,
  PlantUmlArtifact,
} from './chatArtifacts';
import {
  ANSWER_AREA_LANGUAGE,
  parseChatAnswerAreaJson,
} from './chatAnswerArea.ts';
import { inferChatAnswerAreaFromText } from './chatAnswerAreaInference.ts';
import { sanitizeAssistantResponseText } from './chatReasoningSanitizer.ts';
import type { ChatMessageWarning } from './chatMessageMetadata';
import {
  createInteractiveTemplatePlaceholder,
  createInteractiveTemplateWarning,
  INTERACTIVE_TEMPLATE_LANGUAGE,
  resolveInteractiveTemplate,
} from './interactiveTemplateArtifact.ts';

export interface StructuredChatResponse {
  answer: string;
  artifacts: ChatArtifact[];
  codeBlocks: Array<Extract<ChatSegment, { type: 'code' }>>;
  followups: string[];
  segments: ChatSegment[];
  warnings: ChatMessageWarning[];
}

const FENCE = '```';
const INTERACTIVE_LANGUAGE = 'interactive-html';
const FOLLOW_UP_LANGUAGE = 'follow-up-questions';
const PLANT_UML_LANGUAGES = new Set(['plantuml', 'puml']);

function sanitizeTitle(value: string) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractArtifactTitle(html: string, index: number) {
  const matchers = [
    /<title[^>]*>([\s\S]*?)<\/title>/i,
    /<h1[^>]*>([\s\S]*?)<\/h1>/i,
    /<h2[^>]*>([\s\S]*?)<\/h2>/i,
  ];

  for (const matcher of matchers) {
    const found = html.match(matcher)?.[1];
    if (!found) {
      continue;
    }

    const title = sanitizeTitle(found);
    if (title) {
      return title.slice(0, 40);
    }
  }

  return `交互演示 ${index + 1}`;
}

function extractPlantUmlTitle(code: string, index: number) {
  const titleLine = code.match(/^\s*title\s+(.+)$/im)?.[1];
  if (titleLine) {
    return sanitizeTitle(titleLine).slice(0, 40);
  }

  const startLine = code.match(/^\s*@startuml\s+(.+)$/im)?.[1];
  if (startLine) {
    return sanitizeTitle(startLine).slice(0, 40);
  }

  return `PlantUML 图示 ${index + 1}`;
}

function createHtmlArtifact(
  messageId: string,
  index: number,
  html: string,
  isComplete: boolean,
  title?: string,
): HtmlArtifact {
  return {
    id: `${messageId}-artifact-${index}`,
    isComplete,
    kind: 'html',
    messageId,
    html: html.trim(),
    title: title?.trim() || extractArtifactTitle(html, index),
  };
}

function createPlantUmlArtifact(
  messageId: string,
  index: number,
  code: string,
  isComplete: boolean,
): PlantUmlArtifact {
  return {
    id: `${messageId}-artifact-${index}`,
    isComplete,
    kind: 'plantuml',
    messageId,
    code: code.trim(),
    title: extractPlantUmlTitle(code, index),
  };
}

function pushTextSegment(segments: ChatSegment[], value: string) {
  if (!value) {
    return;
  }

  segments.push({ type: 'text', content: value });
}

function getLanguage(info: string) {
  return info.trim().split(/\s+/)[0]?.toLowerCase() || 'text';
}

function parseFollowUpQuestions(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^[-*•]\s+/, '')
        .replace(/^\d+[.)、]\s*/, ''),
    )
    .filter(Boolean)
    .slice(0, 4);
}

export function parseStructuredChatResponse(message: ChatMessage): StructuredChatResponse {
  const messageContent =
    message.role === 'assistant'
      ? sanitizeAssistantResponseText(message.content)
      : message.content;
  const segments: ChatSegment[] = [];
  const warnings: ChatMessageWarning[] = [];
  let cursor = 0;
  let artifactIndex = 0;

  while (cursor < messageContent.length) {
    const fenceStart = messageContent.indexOf(FENCE, cursor);

    if (fenceStart === -1) {
      pushTextSegment(segments, messageContent.slice(cursor));
      break;
    }

    pushTextSegment(segments, messageContent.slice(cursor, fenceStart));

    const infoLineEnd = messageContent.indexOf('\n', fenceStart + FENCE.length);
    if (infoLineEnd === -1) {
      pushTextSegment(segments, messageContent.slice(fenceStart));
      break;
    }

    const info = messageContent.slice(fenceStart + FENCE.length, infoLineEnd);
    const language = getLanguage(info);
    const blockStart = infoLineEnd + 1;
    const fenceEnd = messageContent.indexOf(`\n${FENCE}`, blockStart);
    const isComplete = fenceEnd !== -1;
    const blockEnd = isComplete ? fenceEnd : messageContent.length;
    const code = messageContent.slice(blockStart, blockEnd);

    if (language === INTERACTIVE_LANGUAGE) {
      segments.push({
        type: 'artifact',
        artifact: createHtmlArtifact(message.id, artifactIndex, code, isComplete),
      });
      if (!isComplete) {
        warnings.push({
          code: 'incomplete_artifact',
          message: '交互式画布尚未完整输出。',
        });
      }
      artifactIndex += 1;
    } else if (language === INTERACTIVE_TEMPLATE_LANGUAGE) {
      if (!isComplete) {
        const placeholder = createInteractiveTemplatePlaceholder(artifactIndex);
        segments.push({
          type: 'artifact',
          artifact: createHtmlArtifact(
            message.id,
            artifactIndex,
            placeholder.html,
            false,
            placeholder.title,
          ),
        });
        warnings.push({
          code: 'incomplete_artifact',
          message: '交互模板尚未完整输出。',
        });
        artifactIndex += 1;
      } else {
        const resolved = resolveInteractiveTemplate(code);

        if (resolved) {
          segments.push({
            type: 'artifact',
            artifact: createHtmlArtifact(
              message.id,
              artifactIndex,
              resolved.html,
              true,
              resolved.title,
            ),
          });
          artifactIndex += 1;
        } else {
          warnings.push(
            createInteractiveTemplateWarning(
              '交互模板无法解析，本轮未生成稳定画布。',
            ),
          );
        }
      }
    } else if (PLANT_UML_LANGUAGES.has(language)) {
      segments.push({
        type: 'artifact',
        artifact: createPlantUmlArtifact(message.id, artifactIndex, code, isComplete),
      });
      if (!isComplete) {
        warnings.push({
          code: 'incomplete_artifact',
          message: 'PlantUML 图示尚未完整输出。',
        });
      }
      artifactIndex += 1;
    } else if (language === FOLLOW_UP_LANGUAGE) {
      segments.push({
        type: 'followups',
        questions: parseFollowUpQuestions(code),
        isComplete,
      });
    } else if (language === ANSWER_AREA_LANGUAGE) {
      if (!isComplete) {
        warnings.push({
          code: 'incomplete_code_block',
          message: '答题区尚未完整输出。',
        });
      } else {
        const answerArea = parseChatAnswerAreaJson(code);
        if (answerArea) {
          segments.push({
            type: 'answerArea',
            answerArea,
            isComplete,
          });
        } else {
          warnings.push({
            code: 'invalid_artifact',
            message: '答题区配置无法解析，本轮改为普通文字显示。',
          });
        }
      }
    } else {
      segments.push({
        type: 'code',
        language,
        code: code.trimEnd(),
        isComplete,
      });
      if (!isComplete) {
        warnings.push({
          code: 'incomplete_code_block',
          message: '代码块尚未完整输出。',
        });
      }
    }

    cursor = isComplete ? blockEnd + FENCE.length + 1 : messageContent.length;
  }

  if (
    message.role === 'assistant' &&
    !segments.some((segment) => segment.type === 'answerArea')
  ) {
    const answerArea = inferChatAnswerAreaFromText(
      segments
        .filter((segment): segment is Extract<ChatSegment, { type: 'text' }> => segment.type === 'text')
        .map((segment) => segment.content)
        .join('\n'),
    );

    if (answerArea) {
      const followupIndex = segments.findIndex((segment) => segment.type === 'followups');
      const answerAreaSegment: ChatSegment = {
        type: 'answerArea',
        answerArea,
        isComplete: true,
      };

      if (followupIndex === -1) {
        segments.push(answerAreaSegment);
      } else {
        segments.splice(followupIndex, 0, answerAreaSegment);
      }
    }
  }

  return {
    answer: segments
      .filter((segment): segment is Extract<ChatSegment, { type: 'text' }> => segment.type === 'text')
      .map((segment) => segment.content)
      .join('')
      .trim(),
    artifacts: segments
      .filter((segment): segment is Extract<ChatSegment, { type: 'artifact' }> => segment.type === 'artifact')
      .map((segment) => segment.artifact),
    codeBlocks: segments.filter(
      (segment): segment is Extract<ChatSegment, { type: 'code' }> => segment.type === 'code',
    ),
    followups: segments.flatMap((segment) =>
      segment.type === 'followups' && segment.isComplete ? segment.questions : [],
    ),
    segments,
    warnings,
  };
}
