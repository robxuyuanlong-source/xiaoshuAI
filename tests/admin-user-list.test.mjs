import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterAdminUsers,
  paginateAdminUsers,
} from '../src/lib/adminUserList.ts';

const USERS = [
  {
    id: 'admin-1',
    username: 'admin',
    displayName: '系统管理员',
    role: 'admin',
    isActive: true,
    defaultPortal: 'admin',
    canAccessStudio: true,
  },
  {
    id: 'learner-1',
    username: 'alice',
    displayName: 'Alice 学生',
    role: 'learner',
    isActive: true,
    defaultPortal: 'student',
    canAccessStudio: false,
  },
  {
    id: 'learner-2',
    username: 'bob',
    displayName: 'Bob 工作台',
    role: 'learner',
    isActive: false,
    defaultPortal: 'studio',
    canAccessStudio: true,
  },
];

test('filterAdminUsers supports keyword search across username and display name', () => {
  const result = filterAdminUsers(USERS, {
    portal: 'all',
    query: 'alice',
    role: 'all',
    status: 'all',
    studioAccess: 'all',
  });

  assert.deepEqual(
    result.map((user) => user.id),
    ['learner-1'],
  );
});

test('filterAdminUsers combines role, status, portal, and studio filters', () => {
  const result = filterAdminUsers(USERS, {
    portal: 'studio',
    query: '',
    role: 'learner',
    status: 'inactive',
    studioAccess: 'enabled',
  });

  assert.deepEqual(
    result.map((user) => user.id),
    ['learner-2'],
  );
});

test('filterAdminUsers keeps admins when filtering by disabled studio access off', () => {
  const result = filterAdminUsers(USERS, {
    portal: 'all',
    query: '',
    role: 'admin',
    status: 'active',
    studioAccess: 'enabled',
  });

  assert.deepEqual(
    result.map((user) => user.id),
    ['admin-1'],
  );
});

test('paginateAdminUsers clamps page bounds and returns page metadata', () => {
  const result = paginateAdminUsers(USERS, 5, 2);

  assert.equal(result.currentPage, 2);
  assert.equal(result.totalPages, 2);
  assert.equal(result.totalResults, 3);
  assert.deepEqual(
    result.items.map((user) => user.id),
    ['learner-2'],
  );
});
