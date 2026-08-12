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
import { findStudentTutorRelevantSession } from './studentTutor.ts';

export interface StudentHomeAction {
  description: string;
  href: string;
  id: string;
  title: string;
}

export interface StudentHomeFocus {
  badge: string;
  description: string;
  highlight: string;
  title: string;
}

export type StudentHomeTutorLinks = StudentTutorLinks;

export function getStudentHomeFocus(
  plan: LearningPlan | null,
  memory: LearningMemory,
): StudentHomeFocus {
  const currentStage = getCurrentLearningPlanStage(plan);
  const progress = getLearningPlanProgress(plan);

  if (currentStage) {
    return {
      badge:
        plan?.status === 'completed'
          ? '已完成'
          : `第 ${currentStage.stageIndex + 1} 阶段`,
      description:
        currentStage.latestProgressNote?.summary ??
        currentStage.latestAttempt?.evaluation.summary ??
        currentStage.description,
      highlight:
        progress.totalStages > 0
          ? `当前已完成 ${progress.passedStages}/${progress.totalStages} 个阶段`
          : '学习计划已启动',
      title: currentStage.title,
    };
  }

  if (memory.recentGoals.length > 0) {
    return {
      badge: '最近目标',
      description: '你已经有明确目标了，下一步是把目标拆成可执行阶段并开始第一轮学习。',
      highlight: memory.currentLevel
        ? `当前水平：${memory.currentLevel}`
        : '先补充年级、基础和时间安排会更好',
      title: memory.recentGoals[0],
    };
  }

  return {
    badge: '开始学习',
    description: '先按年级选择一个数学知识点，再进入学生导学让 AI 帮你拆计划、讲概念和安排练习。',
    highlight: '从一个具体知识点开始最容易坚持',
    title: '建立你的第一条知识点学习主线',
  };
}

export function buildStudentHomeActions(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentHomeAction[] {
  const currentStage = getCurrentLearningPlanStage(plan);
  const actions: StudentHomeAction[] = [];
  const activeWeakPoints = filterCompletedStudentReviewTopics(
    memory.weakPoints,
    reviewItemStateMap,
  );

  if (currentStage) {
    const currentStageSession = findStudentTutorRelevantSession(sessions, {
      currentStage,
      launchAction: 'current-stage',
      topic: null,
    });

    actions.push({
      description: currentStage.studyActions[0]
        ? `优先完成：${currentStage.studyActions[0]}`
        : '进入学生端导学，继续当前阶段的讲解、演示和追问。',
      href: currentStageSession
        ? buildStudentTutorHref({ sessionId: currentStageSession.id })
        : buildStudentTutorHref({ launch: 'current-stage' }),
      id: 'continue-stage',
      title:
        currentStage.status === 'in_progress' || currentStageSession
          ? `继续 ${currentStage.title}`
          : `开始 ${currentStage.title}`,
    });
  } else {
    actions.push({
      description: memory.recentGoals[0]
        ? `围绕「${memory.recentGoals[0]}」选择对应知识点，再生成分阶段学习计划。`
        : '先按年级选择一个数学知识点，在学生端生成第一份学习计划。',
      href: '/student',
      id: 'create-plan',
      title: '选知识点生成计划',
    });
  }

  if (activeWeakPoints.length > 0) {
    actions.push({
      description: '让 AI 针对这个卡点换一种讲法，或直接给你一题变式做检查。',
      href: buildStudentTutorHref({ launch: 'weak-point', topic: activeWeakPoints[0] }),
      id: 'review-weak-point',
      title: `回看薄弱点：${activeWeakPoints[0]}`,
    });
  } else if (memory.masteredConcepts.length > 0) {
    actions.push({
      description: '用一道稍微变形的题目，确认掌握的内容是否真的稳定。',
      href: buildStudentTutorHref({ launch: 'review-goal', topic: memory.masteredConcepts[0] }),
      id: 'review-mastery',
      title: `复盘已掌握：${memory.masteredConcepts[0]}`,
    });
  } else {
    actions.push({
      description: '先完成一次完整的讲解或练习，对话后这里会开始出现你的薄弱点和掌握点。',
      href: buildStudentTutorHref({ launch: 'diagnose' }),
      id: 'build-memory',
      title: '沉淀第一份学习画像',
    });
  }

  if (sessions.length > 0) {
    actions.push({
      description: `最近一次学习：${sessions[0].title}`,
      href: buildStudentTutorHref({ sessionId: sessions[0].id }),
      id: 'continue-history',
      title: '延续最近学习记录',
    });
  } else {
    actions.push({
      description: '完成一次真实学习对话后，这里会出现你的最近学习轨迹。',
      href: buildStudentTutorHref(),
      id: 'start-history',
      title: '开始第一段学习记录',
    });
  }

  return actions;
}

export function buildStudentHomeTutorLinks(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentHomeTutorLinks {
  const currentStage = getCurrentLearningPlanStage(plan);
  const highlightedWeakPoint =
    filterCompletedStudentReviewTopics(
      currentStage?.latestProgressNote?.weakPoints ?? memory.weakPoints,
      reviewItemStateMap,
    )[0] ?? null;
  const reviewTopic =
    currentStage?.objectives[0]?.title ?? memory.masteredConcepts[0] ?? null;
  return buildStudentTutorLinks({
    currentStage,
    preferredReviewTopic: reviewTopic,
    preferredWeakPoint: highlightedWeakPoint,
    sessionSummaries: sessions,
  });
}
