import { redirect } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { getCurrentUser } from '@/lib/authSession';
import {
  getDefaultSignedInPath,
  normalizeNextPath,
} from '@/lib/authRedirect';
import { hasAnyAdminUser } from '@/lib/authStore';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [currentUser, adminExists] = await Promise.all([
    getCurrentUser(),
    hasAnyAdminUser(),
  ]);
  const nextPath = normalizeNextPath((await searchParams).next);

  if (currentUser) {
    redirect(nextPath ?? getDefaultSignedInPath(currentUser));
  }

  return (
    <main className="theme-shell-auth flex min-h-screen items-center justify-center px-4 py-10">
      <section className="claude-card w-full max-w-[520px] rounded-lg p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
          AI Learning Studio
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-[var(--claude-text-100)]">
          登录或注册
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
          面向年满 18 周岁的成人自学者。登录后可继续阶段计划、专项练习与个人复盘。
        </p>
        <div className="mt-8">
          <LoginForm
            needsSetup={!adminExists}
            nextPath={nextPath}
          />
        </div>
      </section>
    </main>
  );
}
