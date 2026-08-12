import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminThemePanel from '@/components/admin/AdminThemePanel';
import { readAppTheme } from '@/lib/appTheme';
import { requireAdminUser } from '@/lib/authSession';

export default async function AdminThemePage() {
  await requireAdminUser('/admin/theme');
  const currentTheme = readAppTheme();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="全站生效"
        description="全站页面统一读取这里的主题变量，切换后首页、学习、工作台、资料页和后台同时生效。"
        eyebrow="Appearance"
        title="外观设置"
      />
      <AdminThemePanel initialTheme={currentTheme} />
    </div>
  );
}
