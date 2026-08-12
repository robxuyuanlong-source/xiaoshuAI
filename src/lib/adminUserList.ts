import type { AppPortal, AppUserRole } from './authTypes';

export type AdminUserRoleFilter = 'all' | AppUserRole;
export type AdminUserStatusFilter = 'active' | 'all' | 'inactive';
export type AdminUserPortalFilter = 'all' | AppPortal;
export type AdminUserStudioFilter = 'all' | 'disabled' | 'enabled';

export interface AdminUserListEntry {
  canAccessStudio: boolean;
  defaultPortal: AppPortal;
  displayName: string;
  id: string;
  isActive: boolean;
  role: AppUserRole;
  username: string;
}

export interface AdminUserListFilters {
  portal: AdminUserPortalFilter;
  query: string;
  role: AdminUserRoleFilter;
  status: AdminUserStatusFilter;
  studioAccess: AdminUserStudioFilter;
}

export function normalizeAdminUserSearchQuery(query: string) {
  return query.replace(/\s+/g, ' ').trim().toLowerCase();
}

function matchesQuery(user: AdminUserListEntry, query: string) {
  const normalizedQuery = normalizeAdminUserSearchQuery(query);
  if (!normalizedQuery) {
    return true;
  }

  const searchText = [user.displayName, user.username]
    .join(' ')
    .toLowerCase();

  return searchText.includes(normalizedQuery);
}

function matchesStudioAccess(
  user: AdminUserListEntry,
  studioAccess: AdminUserStudioFilter,
) {
  if (studioAccess === 'all') {
    return true;
  }

  return studioAccess === 'enabled'
    ? user.canAccessStudio
    : !user.canAccessStudio;
}

export function filterAdminUsers<T extends AdminUserListEntry>(
  users: T[],
  filters: AdminUserListFilters,
) {
  return users.filter((user) => {
    if (filters.role !== 'all' && user.role !== filters.role) {
      return false;
    }

    if (filters.status === 'active' && !user.isActive) {
      return false;
    }

    if (filters.status === 'inactive' && user.isActive) {
      return false;
    }

    if (filters.portal !== 'all' && user.defaultPortal !== filters.portal) {
      return false;
    }

    if (!matchesStudioAccess(user, filters.studioAccess)) {
      return false;
    }

    return matchesQuery(user, filters.query);
  });
}

export function paginateAdminUsers<T>(
  users: T[],
  page: number,
  pageSize: number,
) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(users.length / safePageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * safePageSize;

  return {
    currentPage,
    items: users.slice(startIndex, startIndex + safePageSize),
    totalPages,
    totalResults: users.length,
  };
}
