import { createId } from './createId';
import { getDatabase } from './database';
import {
  summarizeAgentPayload,
  type AgentToolName,
  type AgentWorkflowStatus,
} from './agentWorkflow';

export interface AgentWorkflowEvent {
  createdAt: number;
  durationMs: number | null;
  errorCode: string | null;
  id: string;
  inputSummary: string;
  resultSummary: string | null;
  status: 'completed' | 'failed' | 'running';
  step: AgentWorkflowStatus;
  toolName: AgentToolName;
  workflowId: string;
  workflowType: string;
}

export async function runAgentTool<T>(input: {
  execute: () => Promise<T>;
  payload: unknown;
  step: AgentWorkflowStatus;
  toolName: AgentToolName;
  userId: string;
  workflowId?: string;
  workflowType: string;
}) {
  const db = getDatabase();
  const eventId = createId();
  const workflowId = input.workflowId ?? createId();
  const startedAt = Date.now();
  db.prepare(`
    INSERT INTO agent_workflow_events (
      id, user_id, workflow_id, workflow_type, step, tool_name, status,
      input_summary, result_summary, error_code, duration_ms, created_at
    ) VALUES (
      :id, :userId, :workflowId, :workflowType, :step, :toolName, 'running',
      :inputSummary, NULL, NULL, NULL, :createdAt
    )
  `).run({
    createdAt: startedAt,
    id: eventId,
    inputSummary: summarizeAgentPayload(input.payload),
    step: input.step,
    toolName: input.toolName,
    userId: input.userId,
    workflowId,
    workflowType: input.workflowType,
  });

  try {
    const result = await input.execute();
    db.prepare(`
      UPDATE agent_workflow_events
      SET status = 'completed', result_summary = :resultSummary, duration_ms = :durationMs
      WHERE id = :id
    `).run({
      durationMs: Date.now() - startedAt,
      id: eventId,
      resultSummary: summarizeAgentPayload(result),
    });
    return { result, workflowId };
  } catch (error) {
    db.prepare(`
      UPDATE agent_workflow_events
      SET status = 'failed', error_code = :errorCode, duration_ms = :durationMs
      WHERE id = :id
    `).run({
      durationMs: Date.now() - startedAt,
      errorCode: error instanceof Error ? error.name.slice(0, 80) : 'unknown_error',
      id: eventId,
    });
    throw error;
  }
}

export async function listAgentWorkflowEvents(userId: string, limit = 24) {
  return getDatabase().prepare(`
    SELECT * FROM agent_workflow_events
    WHERE user_id = :userId
    ORDER BY created_at DESC
    LIMIT :limit
  `).all<Record<string, unknown>>({
    limit: Math.max(1, Math.min(100, Math.round(limit))),
    userId,
  }).map((row): AgentWorkflowEvent => ({
    createdAt: Number(row.created_at),
    durationMs: row.duration_ms === null ? null : Number(row.duration_ms),
    errorCode: row.error_code === null ? null : String(row.error_code),
    id: String(row.id),
    inputSummary: String(row.input_summary),
    resultSummary: row.result_summary === null ? null : String(row.result_summary),
    status: row.status as AgentWorkflowEvent['status'],
    step: row.step as AgentWorkflowStatus,
    toolName: row.tool_name as AgentToolName,
    workflowId: String(row.workflow_id),
    workflowType: String(row.workflow_type),
  }));
}
