import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('updateUser persists learner stage and grade preferences', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'auth-store-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const { createUser, getUserById, updateUser } = await import(
      createImportUrl('../src/lib/authStore.ts')
    );

    const user = await createUser({
      displayName: '学生',
      password: 'password123',
      role: 'learner',
      username: 'student',
    });
    const updated = await updateUser(user.id, {
      gradeLevel: 'grade_7',
      mathStage: 'middle',
    });

    assert.equal(updated.mathStage, 'middle');
    assert.equal(updated.gradeLevel, 'grade_7');

    const reloaded = await getUserById(user.id);
    assert.equal(reloaded?.mathStage, 'middle');
    assert.equal(reloaded?.gradeLevel, 'grade_7');
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
