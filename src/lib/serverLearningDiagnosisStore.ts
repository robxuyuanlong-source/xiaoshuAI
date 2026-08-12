import { createId } from './createId.ts';
import { getDatabase } from './database.ts';
import {
  normalizeDiagnosisAnswers,
  scoreLearningDiagnosis,
  type LearningDiagnosis,
} from './learningDiagnosis.ts';
import {
  normalizeFoundationLevel,
  normalizeGoalContext,
  normalizeLearningDirection,
} from './learningProfile.ts';

function mapDiagnosis(row: Record<string, unknown>): LearningDiagnosis | null {
  const foundationLevel = normalizeFoundationLevel(row.foundation_level);
  const learningDirection = normalizeLearningDirection(row.learning_direction);
  if (!foundationLevel || !learningDirection) return null;

  try {
    return {
      answers: normalizeDiagnosisAnswers(JSON.parse(String(row.answers_json))),
      createdAt: Number(row.created_at),
      foundationLevel,
      goal: String(row.goal),
      id: String(row.id),
      learningDirection,
      result: JSON.parse(String(row.result_json)) as LearningDiagnosis['result'],
      userId: String(row.user_id),
    };
  } catch {
    return null;
  }
}

export async function readLatestLearningDiagnosis(userId: string) {
  const row = getDatabase().prepare(`
    SELECT * FROM learning_diagnostics
    WHERE user_id = :userId
    ORDER BY created_at DESC
    LIMIT 1
  `).get<Record<string, unknown>>({ userId });

  return row ? mapDiagnosis(row) : null;
}

export async function createLearningDiagnosis(userId: string, input: unknown) {
  const value = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  const foundationLevel = normalizeFoundationLevel(value.foundationLevel);
  const learningDirection = normalizeLearningDirection(value.learningDirection);
  const goal = normalizeGoalContext(value.goal);
  if (!foundationLevel || !learningDirection || !goal) {
    throw new Error('请先补齐当前基础、学习方向和能力目标。');
  }

  const answers = normalizeDiagnosisAnswers(value.answers);
  const result = scoreLearningDiagnosis(answers, foundationLevel);
  const diagnosis: LearningDiagnosis = {
    answers,
    createdAt: Date.now(),
    foundationLevel,
    goal,
    id: createId(),
    learningDirection,
    result,
    userId,
  };

  getDatabase().prepare(`
    INSERT INTO learning_diagnostics (
      id, user_id, goal, foundation_level, learning_direction,
      answers_json, result_json, created_at
    ) VALUES (
      :id, :userId, :goal, :foundationLevel, :learningDirection,
      :answersJson, :resultJson, :createdAt
    )
  `).run({
    answersJson: JSON.stringify(answers),
    createdAt: diagnosis.createdAt,
    foundationLevel,
    goal,
    id: diagnosis.id,
    learningDirection,
    resultJson: JSON.stringify(result),
    userId,
  });

  return diagnosis;
}
