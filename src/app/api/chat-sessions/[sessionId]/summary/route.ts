import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  getRecentMessagesForSessionSummary,
  normalizeChatSessionSummary,
  type ChatSessionSummary,
} from '@/lib/chatSessionSummary';
import { readOpenAIChatCompletionConfig } from '@/lib/modelConfig';
import { assertOpenAIConfigured, getOpenAIClient } from '@/lib/openaiClient';
import { executeStructuredModel } from '@/lib/modelExecution';
import {
  readUserChatSessionSummary,
  writeUserChatSessionSummary,
} from '@/lib/serverChatSessionSummaryStore';
import { createTelemetrySpan } from '@/lib/telemetry';

export const runtime = 'nodejs';

const CHAT_SESSION_SUMMARY_PROMPT = `
你是一名会话摘要助手，负责为长对话生成稳定、可复用的学习摘要。

规则：
1. 只输出 JSON，不要使用 Markdown 代码块。
2. 输出必须包含：
- currentTopic
- explainedConcepts
- unresolvedPoints
- activeArtifacts
- summary
3. currentTopic 用一句短语概括当前主线。
4. explainedConcepts 只保留已经讲过、后续还可能相关的知识点。
5. unresolvedPoints 只保留用户仍未完全解决的卡点。
6. activeArtifacts 只保留当前仍有价值的图示、实验或画布标题。
7. summary 用 2 到 5 句话概括高价值上下文，不要流水账。
8. 如果最近消息和旧摘要冲突，以最近消息为准。
9. 默认使用简体中文。
`.trim();

function formatConversation(messages: Array<{ content: string; role: 'user' | 'assistant' }>) {
  return messages
    .map((message) => `${message.role === 'user' ? '学生' : '老师'}：${message.content}`)
    .join('\n');
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const span = createTelemetrySpan('api.chatSessionSummary.post');

  const user = await getRequestUser(req);
  if (!user) {
    span.end({ status: 401 });
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { sessionId } = await params;
    const body = (await req.json()) as {
      messages?: Array<{ content: string; role: 'user' | 'assistant' }>;
    };
    const recentMessages = getRecentMessagesForSessionSummary(body.messages ?? []);
    if (recentMessages.length === 0) {
      span.end({
        messageCount: 0,
        status: 200,
        userId: user.id,
      });
      return NextResponse.json({ summary: null });
    }

    const previousSummary = await readUserChatSessionSummary(user.id, sessionId);
    const completionConfig = readOpenAIChatCompletionConfig();
    const prompt = [
      `已有摘要：${previousSummary ? JSON.stringify(previousSummary, null, 2) : '暂无'}`,
      '',
      '最近消息：',
      formatConversation(recentMessages),
      '',
      '请输出更新后的摘要 JSON。',
    ].join('\n');
    const summary: ChatSessionSummary = process.env.DEMO_MODE === 'true'
      ? normalizeChatSessionSummary({
          activeArtifacts: [],
          currentTopic: previousSummary?.currentTopic ?? '演示学习会话',
          explainedConcepts: previousSummary?.explainedConcepts ?? [],
          unresolvedPoints: previousSummary?.unresolvedPoints ?? [],
          summary: `本轮包含 ${recentMessages.length} 条用于演示的学习消息。`,
        })
      : await executeStructuredModel({
          generate: async (repairInstruction) => {
            assertOpenAIConfigured();
            const completion = await getOpenAIClient().chat.completions.create({
              ...completionConfig,
              temperature: 0.2,
              messages: [
                { role: 'system', content: CHAT_SESSION_SUMMARY_PROMPT },
                { role: 'user', content: prompt },
                ...(repairInstruction ? [{ role: 'system' as const, content: repairInstruction }] : []),
              ],
            });
            return completion.choices[0]?.message?.content ?? null;
          },
          normalize: normalizeChatSessionSummary,
        });
    const savedSummary = await writeUserChatSessionSummary(user.id, sessionId, summary);
    span.end({
      messageCount: recentMessages.length,
      previousSummaryPresent: !!previousSummary,
      sessionId,
      status: 200,
      userId: user.id,
    });

    return NextResponse.json({ summary: savedSummary });
  } catch (error) {
    span.fail(error);
    const message =
      error instanceof Error ? error.message : 'Unknown error while refreshing chat summary.';

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
