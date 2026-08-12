import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('serverStudentReviewItemStateStore saves and clears completed review item state', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'student-review-state-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ getDatabase }, storeModule] = await Promise.all([
      import(createImportUrl('../src/lib/database.ts')),
      import(createImportUrl('../src/lib/serverStudentReviewItemStateStore.ts')),
    ]);

    const {
      readStudentReviewItemStateMap,
      writeStudentReviewItemState,
    } = storeModule;

    const db = getDatabase();
    db.prepare(`
      INSERT INTO users (
        id, username, display_name, role, is_active, password_hash, password_salt,
        created_at, updated_at, last_login_at
      ) VALUES (
        :id, :username, :displayName, :role, :isActive, :passwordHash, :passwordSalt,
        :createdAt, :updatedAt, :lastLoginAt
      )
    `).run({
      createdAt: 1,
      displayName: '学生',
      id: 'user-student-1',
      isActive: 1,
      lastLoginAt: null,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      role: 'learner',
      updatedAt: 1,
      username: 'student',
    });

    await writeStudentReviewItemState(
      'user-student-1',
      'review:导数符号理解',
      'completed',
    );

    const completedMap = await readStudentReviewItemStateMap('user-student-1');
    assert.equal(completedMap['review:导数符号理解']?.status, 'completed');

    await writeStudentReviewItemState(
      'user-student-1',
      'review:导数符号理解',
      'active',
    );

    const activeMap = await readStudentReviewItemStateMap('user-student-1');
    assert.equal(activeMap['review:导数符号理解'], undefined);
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
