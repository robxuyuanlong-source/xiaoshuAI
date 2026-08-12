import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('serverChatSessionStore can save, list, update and delete sessions', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'learning-system-store-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ getDatabase }, { createChatSession }, storeModule] = await Promise.all([
      import(createImportUrl('../src/lib/database.ts')),
      import(createImportUrl('../src/lib/chatSessions.ts')),
      import(createImportUrl('../src/lib/serverChatSessionStore.ts')),
    ]);

    const {
      appendUserChatSessionMessage,
      deleteUserChatSession,
      listUserChatSessionListItems,
      listUserChatSessions,
      patchUserChatSessionMetadata,
      readUserChatSession,
      updateUserChatSessionMessage,
      upsertUserChatSession,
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
      displayName: '测试用户',
      id: 'user-1',
      isActive: 1,
      lastLoginAt: null,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      role: 'learner',
      updatedAt: 1,
      username: 'tester',
    });

    const session = createChatSession([
      {
        content: '欢迎来到测试会话。',
        id: 'message-1',
        role: 'assistant',
        structuredData: null,
      },
      {
        content: '请解释快速排序。',
        id: 'message-2',
        role: 'user',
        structuredData: {
          attachmentSummary: '附件《题目.pdf》已提取文本',
          learningPlanContext: {
            planId: 'plan-1',
            planTitle: '导数计划',
            stageId: 'stage-1',
            stageIndex: 0,
            stageTitle: '导数入门',
          },
          warnings: [],
        },
      },
    ]);
    session.customTitle = '算法会话';
    session.isPinned = true;
    session.teachingMode = 'code';

    await upsertUserChatSession('user-1', session);
    let sessions = await listUserChatSessions('user-1');

    assert.equal(sessions.length, 1);
    assert.equal(sessions[0].customTitle, '算法会话');
    assert.equal(sessions[0].isPinned, true);
    assert.equal(sessions[0].teachingMode, 'code');
    assert.equal(
      sessions[0].messages[1].structuredData?.attachmentSummary,
      '附件《题目.pdf》已提取文本',
    );
    const sessionSummaries = await listUserChatSessionListItems('user-1');
    assert.equal(sessionSummaries.length, 1);
    assert.equal(sessionSummaries[0].title, '算法会话');
    assert.equal(sessionSummaries[0].preview, '请解释快速排序。');
    assert.match(sessionSummaries[0].routingText, /learning-plan-id:plan-1/);
    assert.match(sessionSummaries[0].routingText, /learning-stage-id:stage-1/);

    const patchedSession = await patchUserChatSessionMetadata('user-1', session.id, {
      customTitle: '算法会话 v2',
      isPinned: false,
      selectedArtifactId: 'artifact-1',
      updatedAt: sessions[0].updatedAt + 10,
    });
    assert.equal(patchedSession.customTitle, '算法会话 v2');
    assert.equal(patchedSession.isPinned, false);
    assert.equal(patchedSession.selectedArtifactId, 'artifact-1');

    await appendUserChatSessionMessage(
      'user-1',
      session.id,
      {
        content: '核心思想是分治。',
        id: 'message-3',
        role: 'assistant',
        structuredData: null,
      },
      {
        sessionPatch: {
          updatedAt: patchedSession.updatedAt + 1,
        },
      },
    );
    await updateUserChatSessionMessage('user-1', session.id, 'message-3', {
      structuredData: {
        attachmentSummary: null,
        warnings: [{ code: 'incomplete_followups', message: '追问建议尚未完整输出。' }],
      },
      updatedAt: patchedSession.updatedAt + 2,
    });
    sessions = await listUserChatSessions('user-1');

    assert.equal(sessions[0].customTitle, '算法会话 v2');
    assert.equal(sessions[0].isPinned, false);
    assert.equal(sessions[0].selectedArtifactId, 'artifact-1');
    assert.equal(sessions[0].messages.length, 3);
    assert.equal(
      sessions[0].messages[2].structuredData?.warnings[0].code,
      'incomplete_followups',
    );
    const loadedSession = await readUserChatSession('user-1', session.id);
    assert.equal(loadedSession?.messages[2].content, '核心思想是分治。');

    const deleted = await deleteUserChatSession('user-1', session.id);
    assert.equal(deleted, true);
    assert.equal((await listUserChatSessions('user-1')).length, 0);
  } finally {
    if (typeof globalThis.__learningSystemDb__?.close === 'function') {
      globalThis.__learningSystemDb__.close();
    }
    globalThis.__learningSystemDb__ = undefined;
    process.chdir(previousCwd);
    rmSync(tempDir, { force: true, recursive: true });
  }
});
