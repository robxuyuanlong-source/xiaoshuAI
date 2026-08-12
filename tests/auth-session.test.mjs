import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLoginHref,
  getDefaultSignedInPath,
  normalizeNextPath,
} from '../src/lib/authRedirect.ts';

test('normalizeNextPath keeps safe internal paths', () => {
  assert.equal(normalizeNextPath('/student'), '/student');
  assert.equal(normalizeNextPath('/studio?tab=chat'), '/studio?tab=chat');
});

test('normalizeNextPath rejects unsafe redirect values', () => {
  assert.equal(normalizeNextPath('https://example.com'), null);
  assert.equal(normalizeNextPath('//example.com'), null);
  assert.equal(normalizeNextPath('/\nstudent'), null);
  assert.equal(normalizeNextPath(undefined), null);
});

test('buildLoginHref appends next only for safe paths', () => {
  assert.equal(buildLoginHref('/student'), '/login?next=%2Fstudent');
  assert.equal(buildLoginHref('https://example.com'), '/login');
});

test('getDefaultSignedInPath respects stored admin and learner defaults', () => {
  assert.equal(
    getDefaultSignedInPath({
      id: 'admin-1',
      username: 'admin',
      displayName: 'Admin',
      canAccessStudio: true,
      defaultPortal: 'admin',
      mathStage: null,
      gradeLevel: null,
      role: 'admin',
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      lastLoginAt: null,
    }),
    '/admin',
  );

  assert.equal(
    getDefaultSignedInPath({
      id: 'admin-2',
      username: 'admin-student',
      displayName: 'Admin Student',
      canAccessStudio: true,
      defaultPortal: 'student',
      mathStage: null,
      gradeLevel: null,
      role: 'admin',
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      lastLoginAt: null,
    }),
    '/student',
  );

  assert.equal(
    getDefaultSignedInPath({
      id: 'admin-3',
      username: 'admin-studio',
      displayName: 'Admin Studio',
      canAccessStudio: true,
      defaultPortal: 'studio',
      mathStage: null,
      gradeLevel: null,
      role: 'admin',
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      lastLoginAt: null,
    }),
    '/studio',
  );

  assert.equal(
    getDefaultSignedInPath({
      id: 'learner-1',
      username: 'learner',
      displayName: 'Learner',
      canAccessStudio: true,
      defaultPortal: 'studio',
      mathStage: null,
      gradeLevel: null,
      role: 'learner',
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      lastLoginAt: null,
    }),
    '/studio',
  );

  assert.equal(
    getDefaultSignedInPath({
      id: 'learner-2',
      username: 'student',
      displayName: 'Student',
      canAccessStudio: false,
      defaultPortal: 'student',
      mathStage: 'middle',
      gradeLevel: 'grade_8',
      role: 'learner',
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      lastLoginAt: null,
    }),
    '/student',
  );

  assert.equal(
    getDefaultSignedInPath({
      id: 'learner-3',
      username: 'student-locked',
      displayName: 'Student Locked',
      canAccessStudio: false,
      defaultPortal: 'studio',
      mathStage: null,
      gradeLevel: null,
      role: 'learner',
      isActive: true,
      createdAt: 0,
      updatedAt: 0,
      lastLoginAt: null,
    }),
    '/student',
  );
});
