import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import { AGENT_TOOL_CATALOG } from '@/lib/agentWorkflow';
import { listAgentWorkflowEvents } from '@/lib/serverAgentWorkflowStore';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const limit = Number(new URL(req.url).searchParams.get('limit') ?? 24);
  return NextResponse.json({
    events: await listAgentWorkflowEvents(user.id, limit),
    tools: AGENT_TOOL_CATALOG,
  });
}
