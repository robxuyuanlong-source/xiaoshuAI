'use client';

import {
  formatLicenseFeatureLabels,
  type LicenseAdminSummary,
} from '@/lib/licenseTypes';

interface AdminLicenseListsProps {
  onDeletePlan: (planId: string) => void;
  onRevokeCard: (cardId: string) => void;
  onSetPlanActive: (planId: string, isActive: boolean) => void;
  summary: LicenseAdminSummary;
}

function formatDate(value: number | null) {
  if (!value) {
    return '未设置';
  }

  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(value);
}

export default function AdminLicenseLists({
  onDeletePlan,
  onRevokeCard,
  onSetPlanActive,
  summary,
}: AdminLicenseListsProps) {
  return (
    <>
      <section className="claude-card rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
          套餐列表
        </h2>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {summary.plans.map((plan) => (
            <div
              className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
              key={plan.id}
            >
              <p className="font-semibold text-[var(--claude-text-100)]">
                {plan.name}
              </p>
              <span
                className={[
                  'mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold',
                  plan.isActive
                    ? 'claude-accent-pill'
                    : 'bg-[var(--claude-bg-000)] text-[var(--claude-text-500)]',
                ].join(' ')}
              >
                {plan.isActive ? '启用中' : '已停用'}
              </span>
              <p className="mt-2 text-sm text-[var(--claude-text-500)]">
                {plan.durationDays} 天 / 每日 {plan.dailyChatLimit ?? '不限'} 次
              </p>
              <p className="mt-2 text-sm text-[var(--claude-text-500)]">
                {formatLicenseFeatureLabels(plan.features)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="claude-button-secondary rounded-full px-3 py-1.5 text-xs"
                  onClick={() => onSetPlanActive(plan.id, !plan.isActive)}
                  type="button"
                >
                  {plan.isActive ? '停用套餐' : '重新启用'}
                </button>
                <button
                  className="claude-button-secondary rounded-full px-3 py-1.5 text-xs"
                  onClick={() => onDeletePlan(plan.id)}
                  type="button"
                >
                  删除
                </button>
              </div>
              <p className="mt-3 text-xs leading-5 text-[var(--claude-text-500)]">
                已生成卡或已有权益的套餐不能删除，只能停用。
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="claude-card rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
          最近授权卡
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.14em] text-[var(--claude-text-500)]">
              <tr>
                <th className="py-3">后四位</th>
                <th>套餐</th>
                <th>状态</th>
                <th>兑换</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {summary.cards.map((card) => (
                <tr
                  className="border-t border-[color:var(--claude-border)]"
                  key={card.id}
                >
                  <td className="py-3 font-mono">{card.codeSuffix}</td>
                  <td>{card.planName}</td>
                  <td>{card.status}</td>
                  <td>
                    {card.redeemedCount} / {card.maxRedemptions}
                  </td>
                  <td>{formatDate(card.createdAt)}</td>
                  <td>
                    {card.status === 'unused' ? (
                      <button
                        className="claude-button-secondary rounded-full px-3 py-1.5 text-xs"
                        onClick={() => onRevokeCard(card.id)}
                        type="button"
                      >
                        禁用
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="claude-card rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
          用户权益
        </h2>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {summary.entitlements.map((item) => (
            <div
              className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
              key={item.id}
            >
              <p className="font-semibold text-[var(--claude-text-100)]">
                {item.userDisplayName ?? item.userId} · {item.planName}
              </p>
              <p className="mt-2 text-sm text-[var(--claude-text-500)]">
                {item.status} / 到期 {formatDate(item.expiresAt)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
