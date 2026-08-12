import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('serverStudentPracticeProgressStore saves, reads, and clears synced practice state', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'student-practice-progress-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ getDatabase }, storeModule] = await Promise.all([
      import(createImportUrl('../src/lib/database.ts')),
      import(createImportUrl('../src/lib/serverStudentPracticeProgressStore.ts')),
    ]);

    const {
      clearStudentPracticeProgress,
      readStudentPracticeProgress,
      writeStudentPracticeProgress,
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

    const saved = await writeStudentPracticeProgress('user-student-1', 'modes', {
      modes: {
        foundation: {
          drills: {
            'foundation-1': {
              completed: true,
              notes: 'done',
            },
          },
        },
      },
      version: 1,
    });

    assert.equal(saved.storageKeySuffix, 'modes');
    assert.equal(saved.userId, 'user-student-1');
    assert.equal(saved.state.version, 1);

    const loaded = await readStudentPracticeProgress('user-student-1', 'modes');
    assert.ok(loaded);
    assert.equal(loaded?.storageKeySuffix, 'modes');
    assert.equal(
      loaded?.state.modes.foundation.drills['foundation-1'].completed,
      true,
    );
    assert.equal(
      loaded?.state.modes.foundation.drills['foundation-1'].notes,
      'done',
    );

    const cleared = await clearStudentPracticeProgress('user-student-1', 'modes');
    assert.equal(cleared, true);
    assert.equal(
      await readStudentPracticeProgress('user-student-1', 'modes'),
      null,
    );
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
