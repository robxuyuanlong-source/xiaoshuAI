import { getDatabase } from './database';
import { createId } from './createId';
import {
  normalizeLearningPlanAssessmentDraft,
  normalizeLearningPlanDraft,
  normalizeLearningPlanEvaluation,
  normalizeLearningPlanProgressNote,
  type LearningPlan,
  type LearningPlanAssessment,
  type LearningPlanAttempt,
  type LearningPlanEvaluation,
  type LearningPlanProgressNote,
  type LearningPlanQuestion,
  type LearningPlanStage,
} from './learningPlan.ts';

type PlanRow = {
  created_at: number;
  current_stage_index: number;
  goal: string;
  id: string;
  source_material_summary: string | null;
  status: LearningPlan['status'];
  title: string;
  updated_at: number;
  user_id: string;
};

type StageRow = {
  description: string;
  estimated_minutes: number;
  id: string;
  objectives_json: string;
  pass_criteria_json: string;
  passed_at: number | null;
  plan_id: string;
  prerequisites_json: string;
  stage_index: number;
  status: LearningPlanStage['status'];
  study_actions_json: string;
  title: string;
};

function parseJson<T>(value: string | null | undefined, fallback: T) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function mapPlan(row: PlanRow): Omit<LearningPlan, 'stages'> {
  return {
    createdAt: row.created_at,
    currentStageIndex: row.current_stage_index,
    goal: row.goal,
    id: row.id,
    sourceMaterialSummary: row.source_material_summary,
    status: row.status,
    title: row.title,
    updatedAt: row.updated_at,
    userId: row.user_id,
  };
}

function mapStage(row: StageRow): LearningPlanStage {
  const draft = normalizeLearningPlanDraft({
    goal: 'placeholder',
    stages: [
      {
        description: row.description,
        estimatedMinutes: row.estimated_minutes,
        objectives: parseJson(row.objectives_json, []),
        passCriteria: parseJson(row.pass_criteria_json, {}),
        prerequisites: parseJson(row.prerequisites_json, []),
        studyActions: parseJson(row.study_actions_json, []),
        title: row.title,
      },
    ],
    title: 'placeholder',
  });

  if (!draft) {
    throw new Error('Stored learning plan stage is invalid.');
  }

  return {
    ...draft.stages[0],
    id: row.id,
    latestAssessment: null,
    latestAttempt: null,
    latestProgressNote: null,
    passedAt: row.passed_at,
    planId: row.plan_id,
    stageIndex: row.stage_index,
    status: row.status,
  };
}

function mapAssessment(
  row: {
    answer_key_json: string;
    created_at: number;
    id: string;
    plan_id: string;
    questions_json: string;
    rubric_json: string;
    stage_id: string;
    version: number;
  },
): LearningPlanAssessment | null {
  const normalized = normalizeLearningPlanAssessmentDraft({
    answerKey: parseJson(row.answer_key_json, {}),
    questions: parseJson<LearningPlanQuestion[]>(row.questions_json, []),
    rubric: parseJson<string[]>(row.rubric_json, []),
  });

  if (!normalized) {
    return null;
  }

  return {
    answerKey: normalized.answerKey,
    createdAt: row.created_at,
    id: row.id,
    planId: row.plan_id,
    questions: normalized.questions,
    rubric: normalized.rubric,
    stageId: row.stage_id,
    version: row.version,
  };
}

function getSpecificAssessmentRow(planId: string, stageId: string, assessmentId: string) {
  return getDatabase().prepare(`
    SELECT *
    FROM stage_assessments
    WHERE id = :assessmentId AND plan_id = :planId AND stage_id = :stageId
    LIMIT 1
  `).get<{
    answer_key_json: string;
    created_at: number;
    id: string;
    plan_id: string;
    questions_json: string;
    rubric_json: string;
    stage_id: string;
    version: number;
  }>({
    assessmentId,
    planId,
    stageId,
  });
}

function mapAttempt(
  row: {
    assessment_id: string;
    created_at: number;
    evaluation_json: string;
    id: string;
    plan_id: string;
    result: LearningPlanAttempt['result'];
    stage_id: string;
    user_answers_json: string;
  },
  stage: LearningPlanStage,
): LearningPlanAttempt {
  const evaluation = normalizeLearningPlanEvaluation(
    parseJson<LearningPlanEvaluation | null>(row.evaluation_json, null),
    stage.objectives,
  );

  return {
    assessmentId: row.assessment_id,
    createdAt: row.created_at,
    evaluation,
    id: row.id,
    planId: row.plan_id,
    result: row.result,
    stageId: row.stage_id,
    userAnswers: parseJson<Record<string, string>>(row.user_answers_json, {}),
  };
}

function mapProgressNote(
  row: {
    created_at: number;
    evidence_json: string;
    id: string;
    plan_id: string;
    recommended_next_actions_json: string;
    stage_id: string;
    summary: string;
    weak_points_json: string;
  },
): LearningPlanProgressNote {
  const normalized = normalizeLearningPlanProgressNote({
    evidence: parseJson(row.evidence_json, []),
    recommendedNextActions: parseJson(row.recommended_next_actions_json, []),
    summary: row.summary,
    weakPoints: parseJson(row.weak_points_json, []),
  });

  return {
    createdAt: row.created_at,
    evidence: normalized.evidence,
    id: row.id,
    planId: row.plan_id,
    recommendedNextActions: normalized.recommendedNextActions,
    stageId: row.stage_id,
    summary: normalized.summary,
    weakPoints: normalized.weakPoints,
  };
}

function getOwnedPlanRow(planId: string, userId: string) {
  return getDatabase()
    .prepare(`
      SELECT *
      FROM learning_plans
      WHERE id = :planId AND user_id = :userId
    `)
    .get<PlanRow>({ planId, userId });
}

function getCurrentActivePlanRow(userId: string) {
  return getDatabase()
    .prepare(`
      SELECT *
      FROM learning_plans
      WHERE user_id = :userId AND status = 'active'
      ORDER BY updated_at DESC
      LIMIT 1
    `)
    .get<PlanRow>({ userId });
}

function getOwnedStageRow(planId: string, stageId: string) {
  return getDatabase()
    .prepare(`
      SELECT *
      FROM learning_plan_stages
      WHERE plan_id = :planId AND id = :stageId
    `)
    .get<StageRow>({ planId, stageId });
}

function getCurrentStageRow(planId: string, currentStageIndex: number) {
  const db = getDatabase();
  const exactStageRow = db.prepare(`
    SELECT *
    FROM learning_plan_stages
    WHERE plan_id = :planId AND stage_index = :stageIndex
    LIMIT 1
  `).get<StageRow>({
    planId,
    stageIndex: currentStageIndex,
  });

  if (exactStageRow) {
    return exactStageRow;
  }

  return db.prepare(`
    SELECT *
    FROM learning_plan_stages
    WHERE plan_id = :planId
    ORDER BY
      CASE status
        WHEN 'in_progress' THEN 0
        WHEN 'available' THEN 1
        WHEN 'passed' THEN 2
        ELSE 3
      END,
      stage_index ASC
    LIMIT 1
  `).get<StageRow>({ planId });
}

function buildLearningPlanPromptContext(planRow: PlanRow, stageRow: StageRow | null | undefined) {
  return {
    ...mapPlan(planRow),
    stages: stageRow ? [mapStage(stageRow)] : [],
  };
}

async function hydrateLearningPlan(planRow: PlanRow | null | undefined) {
  if (!planRow) {
    return null;
  }

  const db = getDatabase();
  const stages = db
    .prepare(`
      SELECT *
      FROM learning_plan_stages
      WHERE plan_id = :planId
      ORDER BY stage_index ASC
    `)
    .all<StageRow>({ planId: planRow.id })
    .map(mapStage);
  const assessmentRows = db.prepare(`
    SELECT *
    FROM stage_assessments
    WHERE plan_id = :planId
    ORDER BY created_at DESC
  `).all<{
    answer_key_json: string;
    created_at: number;
    id: string;
    plan_id: string;
    questions_json: string;
    rubric_json: string;
    stage_id: string;
    version: number;
  }>({ planId: planRow.id });
  const attemptRows = db.prepare(`
    SELECT *
    FROM assessment_attempts
    WHERE plan_id = :planId
    ORDER BY created_at DESC
  `).all<{
    assessment_id: string;
    created_at: number;
    evaluation_json: string;
    id: string;
    plan_id: string;
    result: LearningPlanAttempt['result'];
    stage_id: string;
    user_answers_json: string;
  }>({ planId: planRow.id });
  const noteRows = db.prepare(`
    SELECT *
    FROM stage_progress_notes
    WHERE plan_id = :planId
    ORDER BY created_at DESC
  `).all<{
    created_at: number;
    evidence_json: string;
    id: string;
    plan_id: string;
    recommended_next_actions_json: string;
    stage_id: string;
    summary: string;
    weak_points_json: string;
  }>({ planId: planRow.id });

  const latestAssessments = new Map<string, LearningPlanAssessment>();
  for (const row of assessmentRows) {
    if (latestAssessments.has(row.stage_id)) {
      continue;
    }

    const assessment = mapAssessment(row);
    if (assessment) {
      latestAssessments.set(row.stage_id, assessment);
    }
  }

  const latestAttempts = new Map<string, LearningPlanAttempt>();
  for (const row of attemptRows) {
    if (latestAttempts.has(row.stage_id)) {
      continue;
    }

    const stage = stages.find((item) => item.id === row.stage_id);
    if (!stage) {
      continue;
    }

    latestAttempts.set(row.stage_id, mapAttempt(row, stage));
  }

  const latestProgressNotes = new Map<string, LearningPlanProgressNote>();
  for (const row of noteRows) {
    if (latestProgressNotes.has(row.stage_id)) {
      continue;
    }

    latestProgressNotes.set(row.stage_id, mapProgressNote(row));
  }

  return {
    ...mapPlan(planRow),
    stages: stages.map((stage) => ({
      ...stage,
      latestAssessment: latestAssessments.get(stage.id) ?? null,
      latestAttempt: latestAttempts.get(stage.id) ?? null,
      latestProgressNote: latestProgressNotes.get(stage.id) ?? null,
    })),
  };
}

async function readOwnedPlan(planId: string, userId: string) {
  const row = getOwnedPlanRow(planId, userId);

  return hydrateLearningPlan(row);
}

async function readOwnedStage(planId: string, stageId: string, userId: string) {
  const plan = await readOwnedPlan(planId, userId);
  if (!plan) {
    throw new Error('学习计划不存在。');
  }

  const stage = plan.stages.find((item) => item.id === stageId);
  if (!stage) {
    throw new Error('学习阶段不存在。');
  }

  return { plan, stage };
}

export async function readCurrentLearningPlan(userId: string) {
  const row = getCurrentActivePlanRow(userId);

  return hydrateLearningPlan(row);
}

export async function readCurrentLearningPlanPromptContext(userId: string) {
  const planRow = getCurrentActivePlanRow(userId);
  if (!planRow) {
    return null;
  }

  return buildLearningPlanPromptContext(
    planRow,
    getCurrentStageRow(planRow.id, planRow.current_stage_index),
  );
}

export async function readCurrentLearningPlanStagePromptContext(
  userId: string,
  planId: string,
  stageId: string,
) {
  const planRow = getCurrentActivePlanRow(userId);
  if (!planRow || planRow.id !== planId) {
    return null;
  }

  const stageRow = getOwnedStageRow(planId, stageId);
  if (!stageRow) {
    return null;
  }

  const plan = buildLearningPlanPromptContext(planRow, stageRow);
  const [stage] = plan.stages;

  return stage ? { plan, stage } : null;
}

export async function readCurrentLearningPlanStageAssessmentPromptContext(
  userId: string,
  planId: string,
  stageId: string,
  assessmentId: string,
) {
  const planContext = await readCurrentLearningPlanStagePromptContext(
    userId,
    planId,
    stageId,
  );
  if (!planContext) {
    return null;
  }

  const assessmentRow = getSpecificAssessmentRow(planId, stageId, assessmentId);
  const assessment = assessmentRow ? mapAssessment(assessmentRow) : null;
  if (!assessment) {
    return null;
  }

  return {
    assessment,
    plan: {
      ...planContext.plan,
      stages: planContext.plan.stages.map((stage) =>
        stage.id === stageId
          ? {
              ...stage,
              latestAssessment: assessment,
            }
          : stage,
      ),
    },
    stage: {
      ...planContext.stage,
      latestAssessment: assessment,
    },
  };
}

export async function readLatestLearningPlan(userId: string) {
  const row = getDatabase()
    .prepare(`
      SELECT *
      FROM learning_plans
      WHERE user_id = :userId AND status <> 'archived'
      ORDER BY
        CASE status
          WHEN 'active' THEN 0
          WHEN 'draft' THEN 1
          WHEN 'completed' THEN 2
          ELSE 3
        END,
        updated_at DESC
      LIMIT 1
    `)
    .get<PlanRow>({ userId });

  return hydrateLearningPlan(row);
}

function listLearningPlanChatSessionIds(userId: string, plan: LearningPlan) {
  const rows = getDatabase()
    .prepare(`
      SELECT
        chat_sessions.id AS session_id,
        chat_messages.content,
        chat_messages.structured_data_json
      FROM chat_sessions
      INNER JOIN chat_messages ON chat_messages.session_id = chat_sessions.id
      WHERE chat_sessions.user_id = :userId
    `)
    .all<{
      content: string;
      session_id: string;
      structured_data_json: string | null;
    }>({ userId });
  const sessionIds = new Set<string>();

  for (const row of rows) {
    const context = parseJson<{
      learningPlanContext?: {
        planId?: unknown;
      };
    } | null>(row.structured_data_json, null)?.learningPlanContext;

    if (context?.planId === plan.id) {
      sessionIds.add(row.session_id);
      continue;
    }

    if (row.content.includes(plan.title)) {
      sessionIds.add(row.session_id);
    }
  }

  return [...sessionIds];
}

function deleteChatSessions(sessionIds: string[], userId: string) {
  if (sessionIds.length === 0) {
    return;
  }

  const placeholders = sessionIds.map((_, index) => `:sessionId${index}`).join(', ');
  const params = {
    userId,
    ...Object.fromEntries(
      sessionIds.map((sessionId, index) => [`sessionId${index}`, sessionId]),
    ),
  };

  getDatabase().prepare(`
    DELETE FROM chat_sessions
    WHERE user_id = :userId AND id IN (${placeholders})
  `).run(params);
}

export async function deleteLearningPlan(userId: string, planId: string) {
  const plan = await readOwnedPlan(planId, userId);
  if (!plan) {
    return {
      didDelete: false,
      plan: null,
    };
  }

  const db = getDatabase();
  const linkedChatSessionIds = listLearningPlanChatSessionIds(userId, plan);

  db.exec('BEGIN');

  try {
    deleteChatSessions(linkedChatSessionIds, userId);
    db.prepare('DELETE FROM assessment_attempts WHERE plan_id = :planId').run({ planId });
    db.prepare('DELETE FROM stage_progress_notes WHERE plan_id = :planId').run({ planId });
    db.prepare('DELETE FROM stage_assessments WHERE plan_id = :planId').run({ planId });
    db.prepare('DELETE FROM learning_plan_stages WHERE plan_id = :planId').run({ planId });
    db.prepare('DELETE FROM learning_plans WHERE id = :planId AND user_id = :userId').run({
      planId,
      userId,
    });

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return {
    didDelete: true,
    plan: await readLatestLearningPlan(userId),
  };
}

export async function createLearningPlan(
  userId: string,
  draftInput: unknown,
  options?: { activate?: boolean },
) {
  const draft = normalizeLearningPlanDraft(draftInput);
  if (!draft) {
    throw new Error('学习计划草案格式不合法。');
  }

  const db = getDatabase();
  const now = Date.now();
  const planId = createId();
  const activate = options?.activate !== false;

  db.exec('BEGIN');

  try {
    if (activate) {
      db.prepare(`
        UPDATE learning_plans
        SET status = 'archived', updated_at = :updatedAt
        WHERE user_id = :userId AND status IN ('draft', 'active')
      `).run({
        updatedAt: now,
        userId,
      });
    }

    db.prepare(`
      INSERT INTO learning_plans (
        id, user_id, title, goal, source_material_summary, status,
        current_stage_index, created_at, updated_at
      ) VALUES (
        :id, :userId, :title, :goal, :sourceMaterialSummary, :status,
        :currentStageIndex, :createdAt, :updatedAt
      )
    `).run({
      createdAt: now,
      currentStageIndex: 0,
      goal: draft.goal,
      id: planId,
      sourceMaterialSummary: draft.sourceMaterialSummary,
      status: activate ? 'active' : 'draft',
      title: draft.title,
      updatedAt: now,
      userId,
    });

    const insertStage = db.prepare(`
      INSERT INTO learning_plan_stages (
        id, plan_id, stage_index, title, description, objectives_json,
        prerequisites_json, study_actions_json, pass_criteria_json,
        estimated_minutes, status, passed_at
      ) VALUES (
        :id, :planId, :stageIndex, :title, :description, :objectivesJson,
        :prerequisitesJson, :studyActionsJson, :passCriteriaJson,
        :estimatedMinutes, :status, :passedAt
      )
    `);

    for (const [index, stage] of draft.stages.entries()) {
      insertStage.run({
        description: stage.description,
        estimatedMinutes: stage.estimatedMinutes,
        id: createId(),
        objectivesJson: JSON.stringify(stage.objectives),
        passCriteriaJson: JSON.stringify(stage.passCriteria),
        passedAt: null,
        planId,
        prerequisitesJson: JSON.stringify(stage.prerequisites),
        stageIndex: index,
        status: activate && index === 0 ? 'available' : 'locked',
        studyActionsJson: JSON.stringify(stage.studyActions),
        title: stage.title,
      });
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return readOwnedPlan(planId, userId);
}

export async function startLearningPlanStage(userId: string, planId: string, stageId: string) {
  const { plan, stage } = await readOwnedStage(planId, stageId, userId);
  if (plan.status !== 'active') {
    throw new Error('只有激活中的学习计划才能开始阶段学习。');
  }

  if (stage.status === 'locked') {
    throw new Error('当前阶段尚未解锁。');
  }

  const now = Date.now();
  getDatabase().prepare(`
    UPDATE learning_plan_stages
    SET status = :status
    WHERE id = :stageId
  `).run({
    stageId,
    status: 'in_progress',
  });
  getDatabase().prepare(`
    UPDATE learning_plans
    SET current_stage_index = :currentStageIndex, updated_at = :updatedAt
    WHERE id = :planId
  `).run({
    currentStageIndex: stage.stageIndex,
    planId,
    updatedAt: now,
  });

  return readOwnedPlan(planId, userId);
}

export async function createStageAssessment(
  userId: string,
  planId: string,
  stageId: string,
  assessmentInput: unknown,
) {
  const { plan, stage } = await readOwnedStage(planId, stageId, userId);
  if (plan.status !== 'active') {
    throw new Error('只有激活中的学习计划才能生成测评。');
  }

  if (stage.status === 'locked') {
    throw new Error('当前阶段尚未解锁。');
  }

  const assessment = normalizeLearningPlanAssessmentDraft(assessmentInput);
  if (!assessment) {
    throw new Error('阶段测评内容格式不合法。');
  }

  const versionRow = getDatabase()
    .prepare(`
      SELECT COALESCE(MAX(version), 0) AS version
      FROM stage_assessments
      WHERE stage_id = :stageId
    `)
    .get<{ version: number }>({ stageId });
  const now = Date.now();
  const assessmentId = createId();

  getDatabase().prepare(`
    INSERT INTO stage_assessments (
      id, plan_id, stage_id, version, questions_json,
      answer_key_json, rubric_json, created_at
    ) VALUES (
      :id, :planId, :stageId, :version, :questionsJson,
      :answerKeyJson, :rubricJson, :createdAt
    )
  `).run({
    answerKeyJson: JSON.stringify(assessment.answerKey),
    createdAt: now,
    id: assessmentId,
    planId,
    questionsJson: JSON.stringify(assessment.questions),
    rubricJson: JSON.stringify(assessment.rubric),
    stageId,
    version: (versionRow?.version ?? 0) + 1,
  });
  getDatabase().prepare(`
    UPDATE learning_plan_stages
    SET status = CASE WHEN status = 'available' THEN 'in_progress' ELSE status END
    WHERE id = :stageId
  `).run({ stageId });
  getDatabase().prepare(`
    UPDATE learning_plans
    SET updated_at = :updatedAt, current_stage_index = :currentStageIndex
    WHERE id = :planId
  `).run({
    currentStageIndex: stage.stageIndex,
    planId,
    updatedAt: now,
  });

  const nextPlan = await readOwnedPlan(planId, userId);
  const nextStage = nextPlan?.stages.find((item) => item.id === stageId) ?? null;
  if (!nextPlan || !nextStage?.latestAssessment) {
    throw new Error('阶段测评保存后读取失败。');
  }

  return {
    assessment: nextStage.latestAssessment,
    plan: nextPlan,
  };
}

export async function saveStageProgressNote(
  userId: string,
  planId: string,
  stageId: string,
  noteInput: unknown,
) {
  const { plan, stage } = await readOwnedStage(planId, stageId, userId);
  if (plan.status !== 'active') {
    throw new Error('只有激活中的学习计划才能刷新阶段进度。');
  }

  if (stage.status === 'locked') {
    throw new Error('当前阶段尚未解锁。');
  }

  const note = normalizeLearningPlanProgressNote(noteInput);
  const now = Date.now();

  getDatabase().prepare(`
    INSERT INTO stage_progress_notes (
      id, plan_id, stage_id, summary, evidence_json,
      weak_points_json, recommended_next_actions_json, created_at
    ) VALUES (
      :id, :planId, :stageId, :summary, :evidenceJson,
      :weakPointsJson, :recommendedNextActionsJson, :createdAt
    )
  `).run({
    createdAt: now,
    evidenceJson: JSON.stringify(note.evidence),
    id: createId(),
    planId,
    recommendedNextActionsJson: JSON.stringify(note.recommendedNextActions),
    stageId,
    summary: note.summary,
    weakPointsJson: JSON.stringify(note.weakPoints),
  });
  getDatabase().prepare(`
    UPDATE learning_plans
    SET updated_at = :updatedAt
    WHERE id = :planId
  `).run({
    planId,
    updatedAt: now,
  });

  const nextPlan = await readOwnedPlan(planId, userId);
  const nextStage = nextPlan?.stages.find((item) => item.id === stageId) ?? null;
  if (!nextPlan || !nextStage?.latestProgressNote) {
    throw new Error('阶段进度保存后读取失败。');
  }

  return {
    note: nextStage.latestProgressNote,
    plan: nextPlan,
  };
}

export async function submitStageAssessmentAttempt(
  userId: string,
  planId: string,
  stageId: string,
  assessmentId: string,
  userAnswers: Record<string, string>,
  evaluationInput: unknown,
) {
  const { stage } = await readOwnedStage(planId, stageId, userId);
  const evaluation = normalizeLearningPlanEvaluation(evaluationInput, stage.objectives);
  const now = Date.now();

  getDatabase().prepare(`
    INSERT INTO assessment_attempts (
      id, plan_id, stage_id, assessment_id, user_answers_json,
      evaluation_json, result, created_at
    ) VALUES (
      :id, :planId, :stageId, :assessmentId, :userAnswersJson,
      :evaluationJson, :result, :createdAt
    )
  `).run({
    assessmentId,
    createdAt: now,
    evaluationJson: JSON.stringify(evaluation),
    id: createId(),
    planId,
    result: evaluation.result,
    stageId,
    userAnswersJson: JSON.stringify(userAnswers),
  });
  getDatabase().prepare(`
    UPDATE learning_plans
    SET updated_at = :updatedAt
    WHERE id = :planId
  `).run({
    planId,
    updatedAt: now,
  });

  const nextPlan = await readOwnedPlan(planId, userId);
  const nextStage = nextPlan?.stages.find((item) => item.id === stageId) ?? null;
  if (!nextPlan || !nextStage?.latestAttempt) {
    throw new Error('测评结果保存后读取失败。');
  }

  return {
    attempt: nextStage.latestAttempt,
    plan: nextPlan,
  };
}

export async function advanceLearningPlanStage(userId: string, planId: string, stageId: string) {
  const { plan, stage } = await readOwnedStage(planId, stageId, userId);
  if (plan.status !== 'active') {
    throw new Error('当前学习计划未激活。');
  }

  if (stage.latestAttempt?.result !== 'pass') {
    throw new Error('当前阶段尚未通过测评，不能进入下一阶段。');
  }

  const db = getDatabase();
  const now = Date.now();
  const nextStage = plan.stages.find((item) => item.stageIndex === stage.stageIndex + 1) ?? null;

  db.exec('BEGIN');

  try {
    db.prepare(`
      UPDATE learning_plan_stages
      SET status = 'passed', passed_at = :passedAt
      WHERE id = :stageId
    `).run({
      passedAt: now,
      stageId,
    });

    if (nextStage) {
      db.prepare(`
        UPDATE learning_plan_stages
        SET status = 'available'
        WHERE id = :stageId AND status = 'locked'
      `).run({ stageId: nextStage.id });
      db.prepare(`
        UPDATE learning_plans
        SET current_stage_index = :currentStageIndex, updated_at = :updatedAt
        WHERE id = :planId
      `).run({
        currentStageIndex: nextStage.stageIndex,
        planId,
        updatedAt: now,
      });
    } else {
      db.prepare(`
        UPDATE learning_plans
        SET status = 'completed', updated_at = :updatedAt
        WHERE id = :planId
      `).run({
        planId,
        updatedAt: now,
      });
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return readOwnedPlan(planId, userId);
}
