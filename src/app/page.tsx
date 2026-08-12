import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ProductHome from '@/components/home/ProductHome';
import { getCurrentUser } from '@/lib/authSession';
import { buildLoginHref, getDefaultSignedInPath } from '@/lib/authRedirect';

export const metadata: Metadata = {
  title: '晓数 AI 成人自学系统',
  description:
    '面向年满 18 周岁的成人自学者，把基线诊断、阶段计划、交互学习、练习测评和个人报告串成闭环。',
};

export default async function HomePage() {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(getDefaultSignedInPath(currentUser));
  }

  return (
    <ProductHome
      studentHref={buildLoginHref('/student')}
      studioHref={buildLoginHref('/studio')}
    />
  );
}
