import type { ReactNode } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import { requireAdminUser } from '@/lib/authSession';

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const currentUser = await requireAdminUser();

  return <AdminShell currentUser={currentUser}>{children}</AdminShell>;
}
