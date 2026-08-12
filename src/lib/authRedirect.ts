import type { AppUser } from './authTypes';

export function normalizeNextPath(
  value: string | string[] | null | undefined,
) {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || typeof candidate !== 'string') {
    return null;
  }

  if (
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.startsWith('/\\') ||
    candidate.includes('\r') ||
    candidate.includes('\n')
  ) {
    return null;
  }

  return candidate;
}

export function buildLoginHref(nextPath?: string | null) {
  const normalizedNextPath = normalizeNextPath(nextPath);
  if (!normalizedNextPath) {
    return '/login';
  }

  return `/login?next=${encodeURIComponent(normalizedNextPath)}`;
}

export function getDefaultSignedInPath(user: AppUser) {
  if (user.defaultPortal === 'studio' && !user.canAccessStudio) {
    return '/student';
  }

  if (user.defaultPortal === 'admin') {
    return '/admin';
  }

  return user.defaultPortal === 'student' ? '/student' : '/studio';
}
