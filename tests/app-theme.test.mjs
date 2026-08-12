import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('appTheme defaults to sage and persists saved values', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'app-theme-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ getDatabase }, themeModule] = await Promise.all([
      import(createImportUrl('../src/lib/database.ts')),
      import(createImportUrl('../src/lib/appTheme.ts')),
    ]);

    const { normalizeAppTheme, readAppTheme, saveAppTheme } = themeModule;

    assert.equal(normalizeAppTheme('balanced'), 'balanced');
    assert.equal(normalizeAppTheme('classic'), 'classic');
    assert.equal(normalizeAppTheme('sage'), 'sage');
    assert.equal(normalizeAppTheme('vivid'), 'vivid');
    assert.equal(normalizeAppTheme('unknown'), 'sage');
    assert.equal(readAppTheme(), 'sage');

    assert.equal(saveAppTheme('balanced'), 'balanced');
    assert.equal(readAppTheme(), 'balanced');

    assert.equal(saveAppTheme('sage'), 'sage');
    assert.equal(readAppTheme(), 'sage');

    assert.equal(saveAppTheme('vivid'), 'vivid');
    assert.equal(readAppTheme(), 'vivid');

    getDatabase()
      .prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (:key, :value)')
      .run({
        key: 'app_theme',
        value: 'broken',
      });

    assert.equal(readAppTheme(), 'sage');
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
