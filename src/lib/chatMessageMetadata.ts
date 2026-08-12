export type ChatMessageWarningCode =
  | 'incomplete_artifact'
  | 'incomplete_code_block'
  | 'incomplete_followups'
  | 'invalid_artifact';

export interface ChatMessageWarning {
  code: ChatMessageWarningCode;
  message: string;
}

export interface ChatMessageLearningPlanContext {
  planId: string;
  planTitle: string;
  stageId: string;
  stageIndex: number;
  stageTitle: string;
}

export interface ChatMessageStructuredData {
  attachmentSummary: string | null;
  learningPlanContext?: ChatMessageLearningPlanContext;
  warnings: ChatMessageWarning[];
}

function normalizeWarning(value: unknown): ChatMessageWarning | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatMessageWarning>;
  if (
    candidate.code !== 'incomplete_artifact' &&
    candidate.code !== 'incomplete_code_block' &&
    candidate.code !== 'incomplete_followups' &&
    candidate.code !== 'invalid_artifact'
  ) {
    return null;
  }

  if (typeof candidate.message !== 'string' || !candidate.message.trim()) {
    return null;
  }

  return {
    code: candidate.code,
    message: candidate.message.trim(),
  };
}

function normalizeLearningPlanContext(value: unknown): ChatMessageLearningPlanContext | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatMessageLearningPlanContext>;
  if (
    typeof candidate.planId !== 'string' ||
    !candidate.planId.trim() ||
    typeof candidate.planTitle !== 'string' ||
    !candidate.planTitle.trim() ||
    typeof candidate.stageId !== 'string' ||
    !candidate.stageId.trim() ||
    typeof candidate.stageTitle !== 'string' ||
    !candidate.stageTitle.trim() ||
    typeof candidate.stageIndex !== 'number' ||
    !Number.isInteger(candidate.stageIndex) ||
    candidate.stageIndex < 0
  ) {
    return null;
  }

  return {
    planId: candidate.planId.trim(),
    planTitle: candidate.planTitle.trim(),
    stageId: candidate.stageId.trim(),
    stageIndex: candidate.stageIndex,
    stageTitle: candidate.stageTitle.trim(),
  };
}

export function normalizeChatMessageStructuredData(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<ChatMessageStructuredData>;
  const warnings = Array.isArray(candidate.warnings)
    ? candidate.warnings
        .map((warning) => normalizeWarning(warning))
        .filter((warning): warning is ChatMessageWarning => warning !== null)
    : [];
  const attachmentSummary =
    typeof candidate.attachmentSummary === 'string' && candidate.attachmentSummary.trim()
      ? candidate.attachmentSummary.trim()
      : null;
  const learningPlanContext = normalizeLearningPlanContext(candidate.learningPlanContext);

  if (!attachmentSummary && warnings.length === 0 && !learningPlanContext) {
    return null;
  }

  return {
    attachmentSummary,
    ...(learningPlanContext ? { learningPlanContext } : {}),
    warnings,
  };
}
