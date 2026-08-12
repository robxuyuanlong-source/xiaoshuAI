import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('serverLearningPlanStore exposes lightweight prompt contexts for active plans', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'learning-plan-store-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ getDatabase }, storeModule] = await Promise.all([
      import(createImportUrl('../src/lib/database.ts')),
      import(createImportUrl('../src/lib/serverLearningPlanStore.ts')),
    ]);

    const {
      createStageAssessment,
      createLearningPlan,
      deleteLearningPlan,
      readCurrentLearningPlanPromptContext,
      readCurrentLearningPlanStageAssessmentPromptContext,
      readCurrentLearningPlanStagePromptContext,
      readLatestLearningPlan,
      startLearningPlanStage,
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
      displayName: '学习者',
      id: 'user-plan-1',
      isActive: 1,
      lastLoginAt: null,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      role: 'learner',
      updatedAt: 1,
      username: 'planner',
    });

    const createdPlan = await createLearningPlan('user-plan-1', {
      goal: '系统掌握极限与连续',
      sourceMaterialSummary: '课本第一章和配套题',
      stages: [
        {
          description: '理解极限的距离直觉和基本记号。',
          estimatedMinutes: 80,
          objectives: [
            { id: 'obj-1', title: '解释极限的基本含义', type: 'concept', required: true },
          ],
          passCriteria: {
            fatalMisconceptionsAllowed: 0,
            minimumObjectiveScore: 0.75,
            needsTransferQuestion: true,
            requiredObjectivesMustPass: true,
          },
          prerequisites: ['函数概念'],
          studyActions: ['先用图像理解，再回到形式化定义'],
          title: '极限入门',
        },
        {
          description: '能把极限直觉迁移到连续性的判断。',
          estimatedMinutes: 90,
          objectives: [
            { id: 'obj-2', title: '判断函数在一点是否连续', type: 'application', required: true },
          ],
          passCriteria: {
            fatalMisconceptionsAllowed: 0,
            minimumObjectiveScore: 0.8,
            needsTransferQuestion: true,
            requiredObjectivesMustPass: true,
          },
          prerequisites: ['极限入门'],
          studyActions: ['做连续性判断题并解释理由'],
          title: '连续性判断',
        },
      ],
      title: '极限与连续学习计划',
    });

    const promptContext = await readCurrentLearningPlanPromptContext('user-plan-1');
    assert.ok(promptContext);
    assert.equal(promptContext.title, '极限与连续学习计划');
    assert.equal(promptContext.stages.length, 1);
    assert.equal(promptContext.stages[0].title, '极限入门');
    assert.equal(promptContext.stages[0].latestAssessment, null);
    assert.equal(promptContext.stages[0].latestAttempt, null);

    await startLearningPlanStage('user-plan-1', createdPlan.id, createdPlan.stages[0].id);
    const stageContext = await readCurrentLearningPlanStagePromptContext(
      'user-plan-1',
      createdPlan.id,
      createdPlan.stages[1].id,
    );

    assert.ok(stageContext);
    assert.equal(stageContext.plan.id, createdPlan.id);
    assert.equal(stageContext.plan.stages.length, 1);
    assert.equal(stageContext.stage.id, createdPlan.stages[1].id);
    assert.equal(stageContext.stage.title, '连续性判断');
    assert.equal(stageContext.stage.latestAssessment, null);

    const assessmentResult = await createStageAssessment(
      'user-plan-1',
      createdPlan.id,
      createdPlan.stages[0].id,
      {
        answerKey: {
          'question-1': '先判断左右极限是否存在且相等，再比较函数值。',
        },
        questions: [
          {
            id: 'question-1',
            objectiveIds: ['obj-2'],
            prompt: '怎样判断函数在某一点连续？',
            type: 'concept',
          },
        ],
        rubric: ['说明左右极限与函数值三者关系'],
      },
    );
    const assessmentContext = await readCurrentLearningPlanStageAssessmentPromptContext(
      'user-plan-1',
      createdPlan.id,
      createdPlan.stages[0].id,
      assessmentResult.assessment.id,
    );

    assert.ok(assessmentContext);
    assert.equal(assessmentContext.plan.id, createdPlan.id);
    assert.equal(assessmentContext.plan.stages.length, 1);
    assert.equal(assessmentContext.stage.id, createdPlan.stages[0].id);
    assert.equal(assessmentContext.assessment.id, assessmentResult.assessment.id);
    assert.equal(
      assessmentContext.stage.latestAssessment?.id,
      assessmentResult.assessment.id,
    );

    db.prepare(`
      INSERT INTO chat_sessions (
        id, user_id, custom_title, is_pinned, teaching_mode,
        selected_artifact_id, created_at, updated_at
      ) VALUES (
        :id, :userId, :customTitle, :isPinned, :teachingMode,
        :selectedArtifactId, :createdAt, :updatedAt
      )
    `).run({
      createdAt: 1,
      customTitle: null,
      id: 'plan-chat-session',
      isPinned: 0,
      selectedArtifactId: null,
      teachingMode: 'auto',
      updatedAt: 1,
      userId: 'user-plan-1',
    });
    db.prepare(`
      INSERT INTO chat_messages (
        id, session_id, role, content, structured_data_json, sort_index, created_at
      ) VALUES (
        :id, :sessionId, :role, :content, :structuredDataJson, :sortIndex, :createdAt
      )
    `).run({
      content: '开始第 1 阶段导学：极限入门',
      createdAt: 1,
      id: 'plan-chat-message',
      role: 'user',
      sessionId: 'plan-chat-session',
      sortIndex: 0,
      structuredDataJson: JSON.stringify({
        attachmentSummary: null,
        learningPlanContext: {
          planId: createdPlan.id,
          planTitle: createdPlan.title,
          stageId: createdPlan.stages[0].id,
          stageIndex: createdPlan.stages[0].stageIndex,
          stageTitle: createdPlan.stages[0].title,
        },
        warnings: [],
      }),
    });

    const otherUserDelete = await deleteLearningPlan('other-user', createdPlan.id);
    assert.equal(otherUserDelete.didDelete, false);
    assert.equal(otherUserDelete.plan, null);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM chat_sessions').get().count,
      1,
    );
    assert.equal((await readLatestLearningPlan('user-plan-1'))?.id, createdPlan.id);

    const deleteResult = await deleteLearningPlan('user-plan-1', createdPlan.id);
    assert.equal(deleteResult.didDelete, true);
    assert.equal(deleteResult.plan, null);
    assert.equal(await readLatestLearningPlan('user-plan-1'), null);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM learning_plan_stages').get().count,
      0,
    );
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM stage_assessments').get().count,
      0,
    );
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM chat_sessions').get().count,
      0,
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
