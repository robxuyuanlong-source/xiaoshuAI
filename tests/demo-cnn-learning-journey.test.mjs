import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

function createImportUrl(relativePath) {
  return new URL(relativePath, import.meta.url).href;
}

test('CNN demo seed creates a complete and repeatable learning journey', async () => {
  const previousCwd = process.cwd();
  const tempDir = mkdtempSync(path.join(tmpdir(), 'cnn-demo-journey-'));

  try {
    process.chdir(tempDir);
    globalThis.__learningSystemDb__ = undefined;

    const [{ getDatabase }, { ensureDemoAccount }, { seedCnnDemoLearningJourney }] =
      await Promise.all([
        import(createImportUrl('../src/lib/database.ts')),
        import(createImportUrl('../src/lib/demoAccount.ts')),
        import(createImportUrl('../src/lib/demoCnnLearningJourney.ts')),
      ]);
    const user = await ensureDemoAccount();

    const firstSummary = await seedCnnDemoLearningJourney(user.id);
    const secondSummary = await seedCnnDemoLearningJourney(user.id);
    const returningDemoUser = await ensureDemoAccount();
    const db = getDatabase();
    const plan = db.prepare(`
      SELECT id, title, status, current_stage_index
      FROM learning_plans
      WHERE user_id = :userId
    `).get({ userId: user.id });
    const stages = db.prepare(`
      SELECT stage_index, status
      FROM learning_plan_stages
      WHERE plan_id = :planId
      ORDER BY stage_index
    `).all({ planId: plan.id });

    assert.equal(firstSummary.stageCount, 5);
    assert.equal(secondSummary.currentStageTitle, '训练、评估与过拟合诊断');
    assert.equal(returningDemoUser.learningDirection, 'computer_science');
    assert.match(returningDemoUser.goalContext ?? '', /卷积神经网络/);
    assert.match(plan.title, /卷积神经网络实战/);
    assert.equal(plan.status, 'active');
    assert.equal(plan.current_stage_index, 2);
    assert.deepEqual(
      stages.map((stage) => stage.status),
      ['passed', 'passed', 'in_progress', 'locked', 'locked'],
    );
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM learning_plans WHERE user_id = ?').get(user.id).count,
      1,
    );
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM stage_assessments').get().count, 3);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM assessment_attempts').get().count, 3);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM stage_progress_notes').get().count, 3);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM chat_sessions WHERE user_id = ?').get(user.id).count,
      4,
    );
    const interactiveMessage = db.prepare(`
      SELECT content
      FROM chat_messages
      WHERE session_id = :sessionId AND role = 'assistant'
    `).get({ sessionId: `cnn-demo-${user.id}-3` });
    assert.match(interactiveMessage.content, /cnn-overfitting-lab/);
    assert.match(interactiveMessage.content, /教学模拟/);
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM student_practice_progress WHERE user_id = ?').get(user.id).count,
      2,
    );
    assert.equal(
      db.prepare('SELECT COUNT(*) AS count FROM learning_diagnostics WHERE user_id = ?').get(user.id).count,
      1,
    );

    const workflowEvents = db.prepare(`
      SELECT workflow_id, status, error_code
      FROM agent_workflow_events
      WHERE user_id = :userId
      ORDER BY created_at
    `).all({ userId: user.id });
    assert.equal(workflowEvents.length, secondSummary.agentWorkflowEventCount);
    assert.equal(new Set(workflowEvents.map((event) => event.workflow_id)).size, 5);
    assert.equal(
      workflowEvents.filter((event) => event.status === 'failed').length,
      1,
    );
    assert.equal(
      workflowEvents.find((event) => event.status === 'failed').error_code,
      'AssessmentSchemaError',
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
