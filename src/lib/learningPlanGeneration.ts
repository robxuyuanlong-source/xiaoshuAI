import type { AppUser } from './authTypes.ts';
import {
  getMathKnowledgePointById,
  type MathKnowledgePoint,
} from './mathKnowledgeCatalog.ts';
import type {
  LearningPlanGenerationInput,
  LearningPlanKnowledgePointInput,
} from './learningPlanPrompts.ts';

export interface LearningPlanGenerationInputResult {
  error: string | null;
  input: LearningPlanGenerationInput | null;
}

export function toLearningPlanGenerationKnowledgePoint(
  knowledgePoint: MathKnowledgePoint,
): LearningPlanKnowledgePointInput {
  return {
    description: knowledgePoint.description,
    gradeLabel: knowledgePoint.gradeLabel,
    gradeLevel: knowledgePoint.gradeLevel,
    id: knowledgePoint.id,
    outcomes: knowledgePoint.outcomes,
    prerequisites: knowledgePoint.prerequisites,
    stageLabel: knowledgePoint.stageLabel,
    strand: knowledgePoint.strand,
    title: knowledgePoint.title,
  };
}

function normalizeOptionalText(value: unknown) {
  return typeof value === 'string' ? value : null;
}

function normalizeWeeklyHours(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

export function normalizeLearningPlanGenerationInputForUser(
  value: unknown,
  _user: Pick<AppUser, 'role'>,
): LearningPlanGenerationInputResult {
  void _user;
  const input =
    value && typeof value === 'object'
      ? (value as Partial<LearningPlanGenerationInput>)
      : {};
  const goal = typeof input.goal === 'string' ? input.goal.trim() : '';

  if (!goal) {
    return { error: '学习目标不能为空。', input: null };
  }

  const knowledgePointId =
    input.knowledgePoint && typeof input.knowledgePoint.id === 'string'
      ? input.knowledgePoint.id
      : null;
  const knowledgePoint = knowledgePointId ? getMathKnowledgePointById(knowledgePointId) : null;

  return {
    error: null,
    input: {
      currentLevel: normalizeOptionalText(input.currentLevel),
      diagnosticSummary: normalizeOptionalText(input.diagnosticSummary),
      examFocus: input.examFocus === true,
      goal,
      knowledgePoint: knowledgePoint
        ? toLearningPlanGenerationKnowledgePoint(knowledgePoint)
        : null,
      materialsSummary: normalizeOptionalText(input.materialsSummary),
      timeline: normalizeOptionalText(input.timeline),
      weeklyHours: normalizeWeeklyHours(input.weeklyHours),
    },
  };
}
