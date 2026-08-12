import AdminAuditPanel from '@/components/AdminAuditPanel';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { listRecentAuthAuditEntries } from '@/lib/authAudit';
import { requireAdminUser } from '@/lib/authSession';

export default async function AdminAuditPage() {
  await requireAdminUser('/admin/audit');
  const auditEntries = await listRecentAuthAuditEntries();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge={`最近 ${auditEntries.length} 条`}
        description="后台关键动作单独沉淀在这里，排查账号和权限问题时不用在长页面里来回滚动。"
        eyebrow="Audit"
        title="审计日志"
      />
      <AdminAuditPanel entries={auditEntries} />
    </div>
  );
}
