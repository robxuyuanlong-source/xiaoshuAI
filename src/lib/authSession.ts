import type { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getUserBySessionId } from './authStore';
import type { AppUser } from './authTypes';
import {
  buildLoginHref,
  getDefaultSignedInPath,
} from './authRedirect';
import { hasActiveFeature } from './licenseEntitlementStore.ts';

export const AUTH_SESSION_COOKIE = 'ai-learning-studio.session';
export const AUTH_SESSION_MAX_AGE = 60 * 60 * 24 * 30;

function shouldUseSecureCookies() {
  return process.env.COOKIE_SECURE === 'true';
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  return getUserBySessionId(cookieStore.get(AUTH_SESSION_COOKIE)?.value);
}

export async function requireCurrentUser(nextPath?: string) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(buildLoginHref(nextPath));
  }

  return user;
}

export async function requireAdminUser(nextPath = '/admin') {
  const user = await requireCurrentUser(nextPath);
  if (user.role !== 'admin') {
    redirect(getDefaultSignedInPath(user));
  }

  return user;
}

export async function requireStudioUser(nextPath = '/studio') {
  const user = await requireCurrentUser(nextPath);
  if (
    user.role === 'admin' ||
    user.canAccessStudio ||
    (await hasActiveFeature(user.id, 'studio'))
  ) {
    return user;
  }

  redirect('/student/activate?feature=studio');
}

export async function getRequestUser(req: NextRequest) {
  return getUserBySessionId(req.cookies.get(AUTH_SESSION_COOKIE)?.value);
}

export function setSessionCookie(response: NextResponse, sessionId: string) {
  response.cookies.set({
    name: AUTH_SESSION_COOKIE,
    value: sessionId,
    httpOnly: true,
    maxAge: AUTH_SESSION_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    secure: shouldUseSecureCookies(),
  });

  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: AUTH_SESSION_COOKIE,
    value: '',
    httpOnly: true,
    maxAge: 0,
    path: '/',
    sameSite: 'lax',
    secure: shouldUseSecureCookies(),
  });

  return response;
}

export function isAdminUser(user: AppUser | null): user is AppUser {
  return !!user && user.role === 'admin';
}
