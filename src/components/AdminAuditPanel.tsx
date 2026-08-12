import type { AuthAuditEntry } from '@/lib/authAudit';

interface AdminAuditPanelProps {
  entries: AuthAuditEntry[];
}

function formatAuditTime(timestamp: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

export default function AdminAuditPanel({ entries }: AdminAuditPanelProps) {
  return (
    <section className="claude-soft-card rounded-[2rem] p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">最近审计日志</h2>
          <p className="mt-1 text-sm text-[var(--claude-text-500)]">
            记录后台关键动作，便于追踪账号和权限变更。
          </p>
        </div>
        <span className="claude-accent-pill inline-flex rounded-full px-3 py-1 text-xs">
          最近 {entries.length} 条
        </span>
      </div>
      <div className="mt-5 space-y-3">
        {entries.length === 0 ? (
          <div className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 text-sm text-[var(--claude-text-500)]">
            还没有审计日志。
          </div>
        ) : (
          entries.map((entry) => (
            <article
              className="rounded-[1.25rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4"
              key={entry.id}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-[var(--claude-text-100)]">
                  {entry.summary}
                </p>
                <span className="text-xs text-[var(--claude-text-500)]">
                  {formatAuditTime(entry.createdAt)}
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--claude-text-500)]">
                操作者：
                {entry.actorDisplayName
                  ? `${entry.actorDisplayName}（@${entry.actorUsername}）`
                  : '系统'}
                {entry.targetDisplayName
                  ? ` ｜ 目标：${entry.targetDisplayName}（@${entry.targetUsername}）`
                  : ''}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
