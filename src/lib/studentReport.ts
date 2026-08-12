import type { ChatSessionListItem } from './chatSessions.ts';
import {
  getCurrentLearningPlanStage,
  getLearningPlanProgress,
  type LearningPlan,
} from './learningPlan.ts';
import type { LearningMemory } from './learningMemory.ts';
import {
  filterCompletedStudentReviewTopics,
  type StudentReviewItemStateMap,
} from './studentReview.ts';
import {
  buildStudentTutorLinks,
  type StudentTutorLinks,
} from './studentTutorCards.ts';
import { buildStudentTutorHref } from './studentTutorHref.ts';

export interface StudentReportMetric {
  detail: string;
  label: string;
  value: string;
}

export interface StudentReportHighlight {
  cta?: string;
  description: string;
  href?: string;
  title: string;
}

export type StudentReportTutorLinks = StudentTutorLinks;

export function buildStudentReportMetrics(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
): StudentReportMetric[] {
  const progress = getLearningPlanProgress(plan);
  const currentStage = getCurrentLearningPlanStage(plan);

  return [
    {
      detail: plan?.title ?? '还没有生成学习计划',
      label: '计划进度',
      value:
        progress.totalStages > 0
          ? `${progress.passedStages}/${progress.totalStages}`
          : '未开始',
    },
    {
      detail: currentStage?.title ?? '等待进入第一阶段',
      label: '当前阶段',
      value: currentStage ? `第 ${currentStage.stageIndex + 1} 阶段` : '未设置',
    },
    {
      detail: memory.currentLevel ?? '继续学习后会逐步识别',
      label: '当前水平',
      value: memory.currentLevel ?? '待识别',
    },
    {
      detail:
        memory.weakPoints[0] ??
        (memory.masteredConcepts[0] ? '已有部分稳定掌握内容' : '继续学习后会记录'),
      label: '薄弱点数',
      value: String(memory.weakPoints.length),
    },
    {
      detail: sessions[0]?.title ?? '还没有产生历史学习记录',
      label: '最近会话',
      value: String(sessions.length),
    },
    {
      detail:
        currentStage?.latestAttempt
          ? currentStage.latestAttempt.evaluation.summary
          : '当前还没有最近测评',
      label: '最近测评',
      value:
        currentStage?.latestAttempt?.result === 'pass'
          ? '通过'
          : currentStage?.latestAttempt?.result === 'review'
            ? '待巩固'
            : currentStage?.latestAttempt?.result === 'fail'
              ? '未通过'
              : '暂无',
    },
  ];
}

export function buildStudentReportHighlights(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentReportHighlight[] {
  const currentStage = getCurrentLearningPlanStage(plan);
  const highlights: StudentReportHighlight[] = [];
  const activeWeakPoints = filterCompletedStudentReviewTopics(
    memory.weakPoints,
    reviewItemStateMap,
  );

  if (currentStage?.latestProgressNote) {
    highlights.push({
      cta: '进入阶段导学',
      description: currentStage.latestProgressNote.summary,
      href: buildStudentTutorHref({ launch: 'current-stage' }),
      title: '最近阶段判断',
    });
  } else if (currentStage?.latestAttempt) {
    highlights.push({
      cta: '回到当前阶段',
      description: currentStage.latestAttempt.evaluation.summary,
      href: buildStudentTutorHref({ launch: 'current-stage' }),
      title: '最近测评结论',
    });
  } else if (currentStage) {
    highlights.push({
      cta: '进入阶段导学',
      description: currentStage.description,
      href: buildStudentTutorHref({ launch: 'current-stage' }),
      title: `当前正在学习 ${currentStage.title}`,
    });
  }

  if (activeWeakPoints.length > 0) {
    highlights.push({
      cta: '专项补强',
      description: activeWeakPoints.join('；'),
      href: buildStudentTutorHref({
        launch: 'weak-point',
        topic: activeWeakPoints[0],
      }),
      title: '当前最值得优先补强的点',
    });
  } else if (memory.masteredConcepts.length > 0) {
    highlights.push({
      cta: '做一次变式复盘',
      description: memory.masteredConcepts.join('；'),
      href: buildStudentTutorHref({
        launch: 'review-goal',
        topic: memory.masteredConcepts[0],
      }),
      title: '最近已沉淀的稳定掌握内容',
    });
  }

  if (sessions.length > 0) {
    highlights.push({
      cta: '恢复这次学习',
      description: `最近一次学习记录是「${sessions[0].title}」。`,
      href: buildStudentTutorHref({ sessionId: sessions[0].id }),
      title: '最近学习轨迹',
    });
  }

  return highlights.slice(0, 3);
}

export function buildStudentReportTutorLinks(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentReportTutorLinks {
  const currentStage = getCurrentLearningPlanStage(plan);
  const highlightedWeakPoint =
    filterCompletedStudentReviewTopics(
      currentStage?.latestProgressNote?.weakPoints ?? memory.weakPoints,
      reviewItemStateMap,
    )[0] ?? null;
  const reviewTopic =
    memory.masteredConcepts[0] ?? currentStage?.objectives[0]?.title ?? null;
  return buildStudentTutorLinks({
    currentStage,
    preferredLaunchAction: highlightedWeakPoint
      ? 'weak-point'
      : reviewTopic
        ? 'review-goal'
        : currentStage
          ? 'current-stage'
          : 'diagnose',
    preferredReviewTopic: reviewTopic,
    preferredWeakPoint: highlightedWeakPoint,
    sessionSummaries: sessions,
  });
}
