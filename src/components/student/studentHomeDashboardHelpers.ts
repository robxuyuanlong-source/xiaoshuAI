import type { LearningMemory } from '@/lib/learningMemory';
import type { LearningPlanStage } from '@/lib/learningPlan';
import {
  filterCompletedStudentReviewTopics,
  type StudentReviewItemStateMap,
} from '@/lib/studentReview';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';

export function formatStudentHomeTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

export function formatStudentHomeStageStatus(status: LearningPlanStage['status']) {
  switch (status) {
    case 'passed':
      return '已完成';
    case 'in_progress':
      return '正在学';
    case 'available':
      return '可开始';
    default:
      return '先完成前面';
  }
}

export function getStudentHomeStageNextStep(stage: LearningPlanStage) {
  if (stage.studyActions.length > 0) {
    return stage.studyActions[0];
  }

  const firstObjective = stage.objectives[0]?.title;
  if (firstObjective) {
    return `先把「${firstObjective}」弄明白，再做一道小题确认。`;
  }

  return '先进入导学，跟着提示完成一小步。';
}

export function getStudentHomePrimaryActionLabel(stage: LearningPlanStage | null) {
  if (!stage) {
    return '选知识点开始学';
  }

  if (stage.status === 'available') {
    return '开始学习';
  }

  if (stage.status === 'passed') {
    return '回顾这一阶段';
  }

  return '继续学习';
}

function uniqueItems(items: string[]) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

export function getStudentHomeWeakPointTopics(
  currentStage: LearningPlanStage | null,
  memory: LearningMemory,
  reviewItemStateMap: StudentReviewItemStateMap,
) {
  const stageWeakPoints = currentStage?.latestProgressNote?.weakPoints ?? [];
  return filterCompletedStudentReviewTopics(
    uniqueItems([...stageWeakPoints, ...memory.weakPoints]),
    reviewItemStateMap,
  ).slice(0, 2);
}

export function getStudentHomePracticeHref({
  currentStage,
  memory,
  weakPoints,
}: {
  currentStage: LearningPlanStage | null;
  memory: LearningMemory;
  weakPoints: string[];
}) {
  if (weakPoints[0]) {
    return buildStudentTutorHref({ launch: 'weak-point', topic: weakPoints[0] });
  }

  const reviewTopic = currentStage?.objectives[0]?.title ?? memory.masteredConcepts[0];
  if (reviewTopic) {
    return buildStudentTutorHref({ launch: 'review-goal', topic: reviewTopic });
  }

  return '/student/practice';
}
