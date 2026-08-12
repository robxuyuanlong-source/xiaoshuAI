import { redirect } from 'next/navigation';
import SetupAdminForm from '@/components/SetupAdminForm';
import { getCurrentUser } from '@/lib/authSession';
import { hasAnyAdminUser } from '@/lib/authStore';

export default async function SetupAdminPage() {
  const [currentUser, adminExists] = await Promise.all([
    getCurrentUser(),
    hasAnyAdminUser(),
  ]);

  if (adminExists) {
    if (currentUser?.role === 'admin') {
      redirect('/admin');
    }

    redirect('/login');
  }

  return (
    <main className="theme-shell-auth flex min-h-screen items-center justify-center px-4 py-10">
      <section className="claude-card w-full max-w-[560px] rounded-[2rem] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
          Bootstrap
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-[var(--claude-text-100)]">
          初始化管理员后台
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
          当前系统还没有管理员。先创建第一个管理员账号，后续由后台统一管理学习用户与权限。
        </p>
        <div className="mt-8">
          <SetupAdminForm />
        </div>
      </section>
    </main>
  );
}
