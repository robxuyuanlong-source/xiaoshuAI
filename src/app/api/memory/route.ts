import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  getRecentMessagesForMemory,
  normalizeLearningMemory,
  type LearningMemorySourceMessage,
} from '@/lib/learningMemory';
import {
  clearServerLearningMemory,
  getUserMemoryOwnerKey,
  readServerLearningMemory,
  writeServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import { readOpenAIChatCompletionConfig } from '@/lib/modelConfig';
import { assertOpenAIConfigured, getOpenAIClient } from '@/lib/openaiClient';
import { executeStructuredModel } from '@/lib/modelExecution';
import { createTelemetrySpan } from '@/lib/telemetry';

export const runtime = 'nodejs';

const MEMORY_PROMPT = `
你在维护一份“学习者长期记忆”。

目标：
1. 只保留对后续教学真正有帮助、且具有一定稳定性的学习信息。
2. 输出要保守，不确定就留空，不要瞎猜。
3. 不记录任何隐私信息，不记录一次性琐事，不记录情绪化表达。
4. 优先更新这些字段：
- currentLevel
- preferredStyles
- masteredConcepts
- weakPoints
- recentGoals

判定规则：
- 只有当用户明确表达、反复表现，或从对话中有较强证据时，才写入记忆。
- “偏好讲法”只记录教学风格偏好，例如“先讲直觉”“喜欢分步骤推导”“想多举例子”。
- “已掌握”只记录相对稳定、已经明显会了的概念，不要把刚解释过一次的内容直接算成掌握。
- “薄弱点”记录反复卡住或明确不会的知识点。
- “最近目标”记录当前一段时间正在攻克的主题。
- 每个条目尽量短，避免重复，数组最多 6 项。

输出要求：
- 只输出一个 JSON 对象
- 不要使用 Markdown 代码块
- 如果没有足够信息，就保留 null 或空数组
`.trim();

interface IncomingBody {
  messages?: LearningMemorySourceMessage[];
}

function formatConversation(messages: LearningMemorySourceMessage[]) {
  return messages
    .map((message) => {
      const roleLabel = message.role === 'user' ? '学习者' : '导师';
      return `${roleLabel}：${message.content}`;
    })
    .join('\n');
}

export async function GET(req: NextRequest) {
  const span = createTelemetrySpan('api.memory.get');

  try {
    const user = await getRequestUser(req);
    if (!user) {
      span.end({ status: 401 });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const memory = await readServerLearningMemory(getUserMemoryOwnerKey(user.id));
    span.end({
      hasMemory: Boolean(
        memory.currentLevel ||
          memory.preferredStyles.length ||
          memory.masteredConcepts.length ||
          memory.recentGoals.length ||
          memory.weakPoints.length,
      ),
      status: 200,
      userId: user.id,
    });
    return NextResponse.json({ memory });
  } catch (error) {
    span.fail(error);
    const message =
      error instanceof Error ? error.message : 'Unknown error while loading memory.';

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const span = createTelemetrySpan('api.memory.post');

  try {
    const user = await getRequestUser(req);
    if (!user) {
      span.end({ status: 401 });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as IncomingBody;
    const ownerKey = getUserMemoryOwnerKey(user.id);
    const existingMemory = await readServerLearningMemory(ownerKey);
    const recentMessages = getRecentMessagesForMemory(body.messages ?? []);

    if (recentMessages.length === 0) {
      span.end({
        messageCount: 0,
        status: 200,
        userId: user.id,
      });
      return NextResponse.json({ memory: existingMemory });
    }

    const completionConfig = readOpenAIChatCompletionConfig();
    const prompt = [
      '已有长期记忆 JSON：',
      JSON.stringify(existingMemory, null, 2),
      '',
      '最近对话：',
      formatConversation(recentMessages),
      '',
      '请基于已有记忆和最近对话，输出更新后的 JSON。',
    ].join('\n');
    const parsedMemory = process.env.DEMO_MODE === 'true'
      ? existingMemory
      : await executeStructuredModel({
          generate: async (repairInstruction) => {
            assertOpenAIConfigured();
            const completion = await getOpenAIClient().chat.completions.create({
              ...completionConfig,
              temperature: 0.2,
              messages: [
                { role: 'system', content: MEMORY_PROMPT },
                { role: 'user', content: prompt },
                ...(repairInstruction ? [{ role: 'system' as const, content: repairInstruction }] : []),
              ],
            });
            return completion.choices[0]?.message?.content ?? null;
          },
          normalize: normalizeLearningMemory,
        });
    const savedMemory = await writeServerLearningMemory(
      ownerKey,
      normalizeLearningMemory(parsedMemory),
    );
    span.end({
      messageCount: recentMessages.length,
      status: 200,
      userId: user.id,
    });

    return NextResponse.json({ memory: savedMemory });
  } catch (error) {
    span.fail(error);
    const message =
      error instanceof Error ? error.message : 'Unknown error while updating memory.';

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const span = createTelemetrySpan('api.memory.delete');

  try {
    const user = await getRequestUser(req);
    if (!user) {
      span.end({ status: 401 });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const memory = await clearServerLearningMemory(getUserMemoryOwnerKey(user.id));
    span.end({ status: 200, userId: user.id });
    return NextResponse.json({ memory });
  } catch (error) {
    span.fail(error);
    const message =
      error instanceof Error ? error.message : 'Unknown error while clearing memory.';

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
