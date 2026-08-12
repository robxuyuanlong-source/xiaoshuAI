import {
  buildAgentTraceGroups,
  summarizeAgentTrace,
  type AgentTraceGroup,
  type AgentTraceStatus,
  type AgentTraceStep,
} from '@/lib/agentTrace';
import type { AgentWorkflowEvent } from '@/lib/serverAgentWorkflowStore';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';

interface AgentTracePanelProps {
  events: AgentWorkflowEvent[];
  studentTheme?: StudentAgeTheme;
}

const STATUS_COPY: Record<AgentTraceStatus, string> = {
  completed: '已完成',
  failed: '有失败步骤',
  running: '进行中',
};

const STEP_STATUS_COPY: Record<AgentTraceStatus, string> = {
  completed: '完成',
  failed: '失败',
  running: '处理中',
};

function formatTimestamp(value: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(value);
}

function getStatusClassName(status: AgentTraceStatus) {
  const base = 'w-fit rounded-full px-3 py-1 text-xs font-semibold';
  if (status === 'failed') {
    return `${base} border border-[color:var(--claude-danger)] text-[var(--claude-danger)]`;
  }
  if (status === 'running') {
    return `${base} claude-accent-pill`;
  }
  return `${base} border border-[color:var(--claude-border)] text-[var(--claude-text-500)]`;
}

function TraceStepItem({ index, step }: { index: number; step: AgentTraceStep }) {
  return (
    <li className="border-t border-[color:var(--claude-border)] py-3 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">
          <span className="mr-2 text-xs font-normal text-[var(--claude-text-500)]">
            {String(index + 1).padStart(2, '0')}
          </span>
          {step.stepLabel}
        </p>
        <p
          className={
            step.status === 'failed'
              ? 'text-xs text-[var(--claude-danger)]'
              : 'text-xs text-[var(--claude-text-500)]'
          }
        >
          {STEP_STATUS_COPY[step.status]} · {step.durationLabel}
          {step.errorCode ? ` · ${step.errorCode}` : ''}
        </p>
      </div>
      <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">
        {step.toolName} — {step.toolLabel}
      </p>
      <div className="mt-2 flex flex-col gap-1">
        <details className="text-xs leading-5 text-[var(--claude-text-500)]">
          <summary className="flex min-h-11 cursor-pointer items-center text-[var(--claude-text-300)]">
            输入摘要
          </summary>
          <pre className="mt-1 overflow-x-auto rounded-lg bg-[var(--claude-bg-100)] p-3 text-xs leading-5 whitespace-pre-wrap break-all">
            {step.inputSummary}
          </pre>
        </details>
        <details className="text-xs leading-5 text-[var(--claude-text-500)]">
          <summary className="flex min-h-11 cursor-pointer items-center text-[var(--claude-text-300)]">
            输出摘要
          </summary>
          <pre className="mt-1 overflow-x-auto rounded-lg bg-[var(--claude-bg-100)] p-3 text-xs leading-5 whitespace-pre-wrap break-all">
            {step.resultSummary ?? '该步骤未返回结果摘要（进行中或已失败）。'}
          </pre>
        </details>
      </div>
    </li>
  );
}

function TraceGroupCard({ group }: { group: AgentTraceGroup }) {
  return (
    <article className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-base font-semibold text-[var(--claude-text-100)]">{group.typeLabel}</p>
          <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">
            {formatTimestamp(group.startedAt)} 起 · {group.steps.length} 次工具调用 · 累计{' '}
            {group.totalDurationLabel}
          </p>
        </div>
        <span className={getStatusClassName(group.status)}>{STATUS_COPY[group.status]}</span>
      </div>
      <ol className="mt-4">
        {group.steps.map((step, index) => (
          <TraceStepItem index={index} key={step.id} step={step} />
        ))}
      </ol>
      {group.truncated ? (
        <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
          该任务链步骤较多，这里只展示最早的若干步；完整记录可通过 <code>/api/agent-workflows</code> 读取。
        </p>
      ) : null}
    </article>
  );
}

export default function AgentTracePanel({ events, studentTheme = 'senior' }: AgentTracePanelProps) {
  const groups = buildAgentTraceGroups(events);
  const summary = summarizeAgentTrace(groups);
  const sectionClassName =
    studentTheme === 'senior' ? 'student-content-section' : 'claude-card rounded-[2rem] p-6';

  return (
    <section className={sectionClassName}>
      <p className="text-sm font-semibold text-[var(--claude-text-100)]">Agent 运行轨迹</p>
      <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
        每次诊断、检索、规划、导学、测评和记忆更新都会作为一次工具调用落库。这里按任务链还原调用顺序、状态、耗时和脱敏后的输入输出摘要，用于复核系统为什么给出当前建议。
      </p>
      {groups.length ? (
        <>
          <p className="mt-4 text-xs leading-5 text-[var(--claude-text-500)]">
            最近 {summary.groupCount} 条任务链 · {summary.stepCount} 次工具调用 · 覆盖{' '}
            {summary.toolCount} 个工具
            {summary.failedGroupCount ? ` · ${summary.failedGroupCount} 条包含失败步骤` : ''}
          </p>
          <div className="mt-4 flex flex-col gap-4">
            {groups.map((group) => (
              <TraceGroupCard group={group} key={group.id} />
            ))}
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm leading-7 text-[var(--claude-text-500)]">
          还没有可展示的调用记录。完成一次基线诊断或生成阶段计划后，这里会出现可追溯的任务链。
        </p>
      )}
      <p className="mt-4 text-xs leading-5 text-[var(--claude-text-500)]">
        摘要在写入前已截断并脱敏，不包含密码、Token、API Key、授权头、附件正文和完整会话内容；记录随账号删除一并清除。失败步骤保留错误类型，用于复盘而不是追责。
      </p>
    </section>
  );
}
