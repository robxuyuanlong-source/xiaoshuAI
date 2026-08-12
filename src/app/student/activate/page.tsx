import StudentLicenseActivationPanel from '@/components/student/StudentLicenseActivationPanel';
import StudentPortalNav from '@/components/student/StudentPortalNav';
import { requireCurrentUser } from '@/lib/authSession';
import { readUserEntitlement } from '@/lib/licenseEntitlementStore';

export default async function StudentActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ feature?: string | string[] }>;
}) {
  const currentUser = await requireCurrentUser('/student/activate');
  const [entitlement, resolvedSearchParams] = await Promise.all([
    readUserEntitlement(currentUser.id),
    searchParams,
  ]);
  const requestedFeature = Array.isArray(resolvedSearchParams.feature)
    ? resolvedSearchParams.feature[0]
    : resolvedSearchParams.feature;

  return (
    <main className="theme-shell-student min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <StudentPortalNav active="activate" />
        <StudentLicenseActivationPanel
          initialEntitlement={entitlement}
          requestedFeature={requestedFeature ?? null}
        />
      </div>
    </main>
  );
}
