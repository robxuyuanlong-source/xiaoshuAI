import AdminLicensePanel from '@/components/admin/AdminLicensePanel';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { requireAdminUser } from '@/lib/authSession';
import { getLicenseAdminSummary } from '@/lib/licenseAdminStore';

export default async function AdminLicensesPage() {
  await requireAdminUser('/admin/licenses');
  const summary = await getLicenseAdminSummary();
  const redeemedCount = summary.cards.filter((card) => card.status === 'redeemed').length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge={`${summary.plans.length} 个套餐 / ${summary.cards.length} 张卡`}
        description={`管理授权套餐、批量生成卡密、导出 CSV，并查看用户权益。已兑换 ${redeemedCount} 张。`}
        eyebrow="Licenses"
        title="会员与授权卡"
      />
      <AdminLicensePanel initialSummary={summary} />
    </div>
  );
}
