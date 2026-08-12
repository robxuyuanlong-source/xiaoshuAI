import Link from 'next/link';
import AdminOverviewPanel from '@/components/admin/AdminOverviewPanel';
import { APP_THEME_OPTIONS } from '@/lib/appThemeConfig';
import { listRecentAuthAuditEntries } from '@/lib/authAudit';
import { requireAdminUser } from '@/lib/authSession';
import { listUsers } from '@/lib/authStore';
import { readAppTheme } from '@/lib/appTheme';
import { readModelConfig } from '@/lib/modelConfig';

export default async function AdminPage() {
  const currentUser = await requireAdminUser();
  const [users, auditEntries] = await Promise.all([
    listUsers(),
    listRecentAuthAuditEntries(),
  ]);
  const currentTheme = readAppTheme();
  const modelConfig = readModelConfig();
  const currentThemeLabel =
    APP_THEME_OPTIONS.find((option) => option.value === currentTheme)?.label ??
    currentTheme;
  const activeAdminCount = users.filter(
    (user) => user.role === 'admin' && user.isActive,
  ).length;
  const recentAuditSummary = auditEntries[0]?.summary ?? '暂无审计记录';
  const managementCards = [
    {
      description: '集中处理新增用户、禁用账号、默认入口、学习阶段和工作台权限。',
      href: '/admin/users',
      label: '进入用户与权限',
      metric: `${users.length} 个账号 / ${activeAdminCount} 个活跃管理员`,
      title: '用户与权限',
    },
    {
      description: '切换全站展示风格，只影响 UI 展示层，不触碰账号和学习数据。',
      href: '/admin/theme',
      label: '调整外观设置',
      metric: `当前：${currentThemeLabel}`,
      title: '外观设置',
    },
    {
      description: '保存多套模型、Base URL 和 API Key 配置，按需要快速切换服务商。',
      href: '/admin/model',
      label: '配置使用模型',
      metric: `当前：${modelConfig.model}`,
      title: '模型配置',
    },
    {
      description: '查看最近后台关键动作，快速定位账号、权限和登录相关变更。',
      href: '/admin/audit',
      label: '查看审计日志',
      metric: recentAuditSummary,
      title: '审计日志',
    },
  ];

  return (
    <div className="space-y-6">
      <AdminOverviewPanel currentUser={currentUser} users={users} />

      <section className="grid gap-4 xl:grid-cols-4">
        {managementCards.map((card) => (
          <Link
            className="claude-card block rounded-[1.7rem] p-5 transition-transform hover:-translate-y-0.5"
            href={card.href}
            key={card.href}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--claude-accent)]">
              {card.title}
            </p>
            <p className="mt-4 text-lg font-semibold text-[var(--claude-text-100)]">
              {card.metric}
            </p>
            <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {card.description}
            </p>
            <span className="mt-5 inline-flex rounded-full border border-[color:var(--claude-border)] px-4 py-2 text-sm text-[var(--claude-text-300)]">
              {card.label}
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
