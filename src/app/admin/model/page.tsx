import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminModelPanel from '@/components/admin/AdminModelPanel';
import { requireAdminUser } from '@/lib/authSession';
import { readModelConfig } from '@/lib/modelConfig';

export default async function AdminModelPage() {
  await requireAdminUser('/admin/model');
  const config = readModelConfig();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge={`当前：${config.model}`}
        description="集中配置后端调用大模型时使用的模型、reasoning_effort、Base URL 和 API Key，可保存多套服务商配置并随时切换。"
        eyebrow="Model Config"
        title="模型配置"
      />
      <AdminModelPanel initialConfig={config} />
    </div>
  );
}
