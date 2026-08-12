import { createId } from './createId';
import {
  normalizeAssessmentResponseFormat,
  type AssessmentResponseFormat,
} from './assessmentResponseFormat.ts';

export type LearningPlanStatus = 'draft' | 'active' | 'completed' | 'archived';
export type LearningPlanStageStatus = 'locked' | 'available' | 'in_progress' | 'passed';
export type LearningPlanObjectiveType = 'concept' | 'application' | 'transfer';
export type LearningPlanAssessmentResult = 'pass' | 'review' | 'fail';
export type LearningPlanEvaluationStatus = 'pass' | 'review' | 'fail';

export interface LearningPlanObjective {
  id: string;
  required: boolean;
  title: string;
  type: LearningPlanObjectiveType;
}

export interface LearningPlanPassCriteria {
  fatalMisconceptionsAllowed: number;
  minimumObjectiveScore: number;
  needsTransferQuestion: boolean;
  requiredObjectivesMustPass: boolean;
}

export interface LearningPlanDraftStage {
  description: string;
  estimatedMinutes: number;
  objectives: LearningPlanObjective[];
  passCriteria: LearningPlanPassCriteria;
  prerequisites: string[];
  studyActions: string[];
  title: string;
}

export interface LearningPlanDraft {
  goal: string;
  sourceMaterialSummary: string | null;
  stages: LearningPlanDraftStage[];
  title: string;
}

export interface LearningPlanQuestion {
  id: string;
  objectiveIds: string[];
  prompt: string;
  responseFormat: AssessmentResponseFormat | null;
  type: LearningPlanObjectiveType;
}

export interface LearningPlanAssessment {
  answerKey: Record<string, string>;
  createdAt: number;
  id: string;
  planId: string;
  questions: LearningPlanQuestion[];
  rubric: string[];
  stageId: string;
  version: number;
}

export interface LearningPlanEvaluationObjective {
  evidence: string[];
  gaps: string[];
  objectiveId: string;
  score: number;
  status: LearningPlanEvaluationStatus;
  title: string;
}

export interface LearningPlanEvaluation {
  fatalMisconceptions: string[];
  nextActions: string[];
  objectives: LearningPlanEvaluationObjective[];
  overallScore: number;
  result: LearningPlanAssessmentResult;
  summary: string;
}

export interface LearningPlanAttempt {
  assessmentId: string;
  createdAt: number;
  evaluation: LearningPlanEvaluation;
  id: string;
  planId: string;
  result: LearningPlanAssessmentResult;
  stageId: string;
  userAnswers: Record<string, string>;
}

export interface LearningPlanProgressNote {
  createdAt: number;
  evidence: string[];
  id: string;
  planId: string;
  recommendedNextActions: string[];
  stageId: string;
  summary: string;
  weakPoints: string[];
}

export interface LearningPlanStage extends LearningPlanDraftStage {
  id: string;
  latestAssessment: LearningPlanAssessment | null;
  latestAttempt: LearningPlanAttempt | null;
  latestProgressNote: LearningPlanProgressNote | null;
  passedAt: number | null;
  planId: string;
  stageIndex: number;
  status: LearningPlanStageStatus;
}

export interface LearningPlan {
  createdAt: number;
  currentStageIndex: number;
  goal: string;
  id: string;
  sourceMaterialSummary: string | null;
  stages: LearningPlanStage[];
  status: LearningPlanStatus;
  title: string;
  updatedAt: number;
  userId: string;
}

const MAX_SHORT_TEXT = 90;
const MAX_BODY_TEXT = 320;
const MAX_LIST_ITEMS = 6;
const MAX_STAGE_COUNT = 8;
const MAX_QUESTIONS = 4;

function normalizeString(value: unknown, maxLength = MAX_SHORT_TEXT) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, maxLength);
}

function normalizeBodyText(value: unknown) {
  return normalizeString(value, MAX_BODY_TEXT);
}

function normalizeStringList(value: unknown, maxLength = MAX_SHORT_TEXT) {
  if (!Array.isArray(value)) {
    return [];
  }

  const uniqueValues = new Set<string>();

  for (const item of value) {
    const normalized = normalizeString(item, maxLength);
    if (!normalized) {
      continue;
    }

    uniqueValues.add(normalized);
    if (uniqueValues.size >= MAX_LIST_ITEMS) {
      break;
    }
  }

  return [...uniqueValues];
}

function normalizeObjectiveType(value: unknown): LearningPlanObjectiveType {
  return value === 'application' || value === 'transfer' ? value : 'concept';
}

function normalizeObjective(value: unknown, index: number): LearningPlanObjective | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<LearningPlanObjective>;
  const title = normalizeString(candidate.title);
  if (!title) {
    return null;
  }

  return {
    id: normalizeString(candidate.id, 60) ?? `objective-${index + 1}-${createId()}`,
    required: candidate.required !== false,
    title,
    type: normalizeObjectiveType(candidate.type),
  };
}

function normalizeObjectives(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item, index) => normalizeObjective(item, index))
    .filter((item): item is LearningPlanObjective => item !== null)
    .slice(0, MAX_LIST_ITEMS);
}

function normalizePassCriteria(value: unknown): LearningPlanPassCriteria {
  const candidate =
    value && typeof value === 'object' ? (value as Partial<LearningPlanPassCriteria>) : {};
  const minimumObjectiveScore =
    typeof candidate.minimumObjectiveScore === 'number'
      ? Math.min(1, Math.max(0.4, candidate.minimumObjectiveScore))
      : 0.75;
  const fatalMisconceptionsAllowed =
    typeof candidate.fatalMisconceptionsAllowed === 'number'
      ? Math.min(2, Math.max(0, Math.round(candidate.fatalMisconceptionsAllowed)))
      : 0;

  return {
    fatalMisconceptionsAllowed,
    minimumObjectiveScore,
    needsTransferQuestion: candidate.needsTransferQuestion !== false,
    requiredObjectivesMustPass: candidate.requiredObjectivesMustPass !== false,
  };
}

function normalizeEstimatedMinutes(value: unknown) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 90;
  }

  return Math.min(360, Math.max(20, Math.round(value)));
}

function normalizeDraftStage(value: unknown): LearningPlanDraftStage | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<LearningPlanDraftStage>;
  const title = normalizeString(candidate.title);
  const description = normalizeBodyText(candidate.description);
  const objectives = normalizeObjectives(candidate.objectives);

  if (!title || !description || objectives.length === 0) {
    return null;
  }

  return {
    description,
    estimatedMinutes: normalizeEstimatedMinutes(candidate.estimatedMinutes),
    objectives,
    passCriteria: normalizePassCriteria(candidate.passCriteria),
    prerequisites: normalizeStringList(candidate.prerequisites),
    studyActions: normalizeStringList(candidate.studyActions, MAX_BODY_TEXT),
    title,
  };
}

export function normalizeLearningPlanDraft(value: unknown): LearningPlanDraft | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<LearningPlanDraft>;
  const title = normalizeString(candidate.title);
  const goal = normalizeBodyText(candidate.goal);

  if (!title || !goal || !Array.isArray(candidate.stages)) {
    return null;
  }

  const stages = candidate.stages
    .map((stage) => normalizeDraftStage(stage))
    .filter((stage): stage is LearningPlanDraftStage => stage !== null)
    .slice(0, MAX_STAGE_COUNT);

  if (stages.length === 0) {
    return null;
  }

  return {
    goal,
    sourceMaterialSummary: normalizeBodyText(candidate.sourceMaterialSummary) ?? null,
    stages,
    title,
  };
}

function normalizeQuestion(value: unknown, index: number): LearningPlanQuestion | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<LearningPlanQuestion>;
  const prompt = normalizeBodyText(candidate.prompt);
  if (!prompt) {
    return null;
  }

  return {
    id: normalizeString(candidate.id, 60) ?? `question-${index + 1}-${createId()}`,
    objectiveIds: normalizeStringList(candidate.objectiveIds, 60),
    prompt,
    responseFormat: normalizeAssessmentResponseFormat(candidate.responseFormat),
    type: normalizeObjectiveType(candidate.type),
  };
}

export function normalizeLearningPlanAssessmentDraft(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as {
    answerKey?: Record<string, unknown>;
    questions?: unknown[];
    rubric?: unknown[];
  };

  if (!Array.isArray(candidate.questions)) {
    return null;
  }

  const questions = candidate.questions
    .map((question, index) => normalizeQuestion(question, index))
    .filter((question): question is LearningPlanQuestion => question !== null)
    .slice(0, MAX_QUESTIONS);

  if (questions.length === 0) {
    return null;
  }

  const answerKey = Object.fromEntries(
    questions.map((question) => [
      question.id,
      normalizeBodyText(candidate.answerKey?.[question.id]) ?? '',
    ]),
  );

  return {
    answerKey,
    questions,
    rubric: normalizeStringList(candidate.rubric, MAX_BODY_TEXT),
  };
}

function normalizeEvaluationObjective(
  value: unknown,
  stageObjectives: LearningPlanObjective[],
): LearningPlanEvaluationObjective | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<LearningPlanEvaluationObjective>;
  const objectiveId = normalizeString(candidate.objectiveId, 60);
  const matchedObjective = stageObjectives.find((objective) => objective.id === objectiveId);
  if (!matchedObjective) {
    return null;
  }

  const rawScore =
    typeof candidate.score === 'number' && !Number.isNaN(candidate.score)
      ? candidate.score
      : 0;

  return {
    evidence: normalizeStringList(candidate.evidence, MAX_BODY_TEXT),
    gaps: normalizeStringList(candidate.gaps, MAX_BODY_TEXT),
    objectiveId: matchedObjective.id,
    score: Math.min(1, Math.max(0, rawScore)),
    status:
      candidate.status === 'pass' || candidate.status === 'review' ? candidate.status : 'fail',
    title: matchedObjective.title,
  };
}

export function normalizeLearningPlanEvaluation(
  value: unknown,
  stageObjectives: LearningPlanObjective[],
): LearningPlanEvaluation {
  const candidate =
    value && typeof value === 'object' ? (value as Partial<LearningPlanEvaluation>) : {};
  const objectives = Array.isArray(candidate.objectives)
    ? candidate.objectives
        .map((objective) => normalizeEvaluationObjective(objective, stageObjectives))
        .filter((objective): objective is LearningPlanEvaluationObjective => objective !== null)
    : [];
  const fallbackScore =
    objectives.length > 0
      ? objectives.reduce((sum, objective) => sum + objective.score, 0) / objectives.length
      : 0;

  return {
    fatalMisconceptions: normalizeStringList(candidate.fatalMisconceptions, MAX_BODY_TEXT),
    nextActions: normalizeStringList(candidate.nextActions, MAX_BODY_TEXT),
    objectives,
    overallScore:
      typeof candidate.overallScore === 'number'
        ? Math.min(1, Math.max(0, candidate.overallScore))
        : fallbackScore,
    result: candidate.result === 'pass' || candidate.result === 'review' ? candidate.result : 'fail',
    summary: normalizeBodyText(candidate.summary) ?? '本次测评仍需继续巩固。',
  };
}

export function normalizeLearningPlanProgressNote(value: unknown) {
  const candidate =
    value && typeof value === 'object'
      ? (value as Partial<LearningPlanProgressNote>)
      : {};

  return {
    evidence: normalizeStringList(candidate.evidence, MAX_BODY_TEXT),
    recommendedNextActions: normalizeStringList(
      candidate.recommendedNextActions,
      MAX_BODY_TEXT,
    ),
    summary: normalizeBodyText(candidate.summary) ?? '当前阶段还缺少稳定的学习证据。',
    weakPoints: normalizeStringList(candidate.weakPoints, MAX_BODY_TEXT),
  };
}

export function getCurrentLearningPlanStage(plan: LearningPlan | null) {
  if (!plan) {
    return null;
  }

  return (
    plan.stages.find((stage) => stage.status === 'in_progress') ??
    plan.stages.find((stage) => stage.status === 'available') ??
    plan.stages.at(-1) ??
    null
  );
}

export function getLearningPlanProgress(plan: LearningPlan | null) {
  if (!plan || plan.stages.length === 0) {
    return {
      passedStages: 0,
      percentage: 0,
      totalStages: 0,
    };
  }

  const passedStages = plan.stages.filter((stage) => stage.status === 'passed').length;

  return {
    passedStages,
    percentage: Math.round((passedStages / plan.stages.length) * 100),
    totalStages: plan.stages.length,
  };
}
