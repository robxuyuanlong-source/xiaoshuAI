import AdminDashboard from '@/components/AdminDashboard';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { requireAdminUser } from '@/lib/authSession';
import { listUsers } from '@/lib/authStore';

export default async function AdminUsersPage() {
  const currentUser = await requireAdminUser('/admin/users');
  const users = await listUsers();
  const learnerCount = users.filter((user) => user.role === 'learner').length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge={`${users.length} 个账号 / ${learnerCount} 个学习用户`}
        description="把新增账号、权限编辑和入口分流留在同一个操作页；总览、外观和审计不再挤在这里。"
        eyebrow="Users"
        title="用户与权限"
      />
      <AdminDashboard currentUser={currentUser} initialUsers={users} />
    </div>
  );
}
