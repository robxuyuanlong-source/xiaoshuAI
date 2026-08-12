import type { ChatSessionListItem } from './chatSessions.ts';
import { getCurrentLearningPlanStage, type LearningPlan } from './learningPlan.ts';
import type { LearningMemory } from './learningMemory.ts';
import { buildStudentTutorHref } from './studentTutorHref.ts';

export type StudentReviewChecklistPriority = 'high' | 'medium' | 'low';
export type StudentReviewChecklistSource = 'assessment' | 'progress' | 'memory';
export type StudentReviewItemStatus = 'active' | 'completed';
export type StudentReviewCauseTag =
  | '定义不清'
  | '符号混淆'
  | '图像直觉不足'
  | '步骤跳步'
  | '迁移应用不稳'
  | '需要回忆';
export type StudentReviewSchedule =
  | '今天回看'
  | '24 小时内'
  | '3 天内复盘'
  | '本周回看';

export interface StudentReviewChecklistItem {
  actionLabel: string;
  causeTag: StudentReviewCauseTag;
  detail: string;
  href: string;
  id: string;
  itemKey: string;
  priority: StudentReviewChecklistPriority;
  reviewSchedule: StudentReviewSchedule;
  status: StudentReviewItemStatus;
  statusUpdatedAt: number | null;
  source: StudentReviewChecklistSource;
  title: string;
}

export interface StudentReviewItemState {
  itemKey: string;
  status: StudentReviewItemStatus;
  updatedAt: number;
}

export type StudentReviewItemStateMap = Record<string, StudentReviewItemState>;

function normalizeKey(value: string) {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function createStudentReviewItemKey(topic: string) {
  return `review:${normalizeKey(topic)}`;
}

export function isStudentReviewTopicCompleted(
  topic: string | null | undefined,
  stateMap: StudentReviewItemStateMap,
) {
  if (!topic) {
    return false;
  }

  return stateMap[createStudentReviewItemKey(topic)]?.status === 'completed';
}

export function filterCompletedStudentReviewTopics(
  topics: string[],
  stateMap: StudentReviewItemStateMap,
) {
  return topics.filter((topic) => !isStudentReviewTopicCompleted(topic, stateMap));
}

function getPriorityRank(priority: StudentReviewChecklistPriority) {
  switch (priority) {
    case 'high':
      return 3;
    case 'medium':
      return 2;
    default:
      return 1;
  }
}

function getRecentSessionTitle(
  sessions: ChatSessionListItem[],
  topic: string,
) {
  const normalizedTopic = normalizeKey(topic);
  return (
    sessions.find((session) => normalizeKey(session.title).includes(normalizedTopic))?.title ??
    sessions.find((session) => normalizeKey(session.preview).includes(normalizedTopic))?.title ??
    null
  );
}

function inferReviewCauseTag(topic: string, source: StudentReviewChecklistSource) {
  if (/符号|记号|字母/.test(topic)) {
    return '符号混淆' satisfies StudentReviewCauseTag;
  }

  if (/图像|几何|曲线|切线|面积/.test(topic)) {
    return '图像直觉不足' satisfies StudentReviewCauseTag;
  }

  if (/步骤|推导|过程|对应|计算/.test(topic)) {
    return '步骤跳步' satisfies StudentReviewCauseTag;
  }

  if (/应用|变式|迁移|综合/.test(topic)) {
    return '迁移应用不稳' satisfies StudentReviewCauseTag;
  }

  if (/定义|概念|直觉|意义|理解/.test(topic)) {
    return '定义不清' satisfies StudentReviewCauseTag;
  }

  return source === 'memory' ? '需要回忆' : '定义不清';
}

function getReviewSchedule(
  priority: StudentReviewChecklistPriority,
  source: StudentReviewChecklistSource,
) {
  if (priority === 'high') {
    return '今天回看' satisfies StudentReviewSchedule;
  }

  if (source === 'assessment') {
    return '24 小时内' satisfies StudentReviewSchedule;
  }

  if (source === 'progress') {
    return '3 天内复盘' satisfies StudentReviewSchedule;
  }

  return '本周回看' satisfies StudentReviewSchedule;
}

export function buildStudentReviewChecklist(
  plan: LearningPlan | null,
  memory: LearningMemory,
  sessions: ChatSessionListItem[],
) {
  const currentStage = getCurrentLearningPlanStage(plan);
  const checklist: StudentReviewChecklistItem[] = [];
  const seenTopics = new Set<string>();

  function pushItem(item: StudentReviewChecklistItem, topic: string) {
    const normalizedTopic = normalizeKey(topic);
    if (!normalizedTopic || seenTopics.has(normalizedTopic)) {
      return;
    }

    seenTopics.add(normalizedTopic);
    checklist.push(item);
  }

  if (currentStage?.latestAttempt) {
    for (const objective of currentStage.latestAttempt.evaluation.objectives) {
      if (objective.gaps.length === 0) {
        continue;
      }

      const primaryGap = objective.gaps[0];
      const sessionTitle = getRecentSessionTitle(sessions, primaryGap);
      pushItem(
        {
          actionLabel: '去补这个卡点',
          causeTag: inferReviewCauseTag(primaryGap, 'assessment'),
          detail: sessionTitle
            ? `最近这类问题出现在「${sessionTitle}」，先围绕「${primaryGap}」补一个最小例子，再回到测评验证。`
            : `最近测评暴露出「${primaryGap}」还不稳，建议先补一个最小例子，再回到测评验证。`,
          href: buildStudentTutorHref({ launch: 'weak-point', topic: primaryGap }),
          id: `assessment-${objective.objectiveId}`,
          itemKey: createStudentReviewItemKey(primaryGap),
          priority:
            objective.status === 'fail' || currentStage.latestAttempt.result === 'fail'
              ? 'high'
              : 'medium',
          reviewSchedule: getReviewSchedule(
            objective.status === 'fail' || currentStage.latestAttempt.result === 'fail'
              ? 'high'
              : 'medium',
            'assessment',
          ),
          status: 'active',
          statusUpdatedAt: null,
          source: 'assessment',
          title: `复习：${objective.title}`,
        },
        primaryGap,
      );
    }
  }

  if (currentStage?.latestProgressNote) {
    currentStage.latestProgressNote.weakPoints.forEach((weakPoint, index) => {
      pushItem(
        {
          actionLabel: '按反馈复习',
          causeTag: inferReviewCauseTag(weakPoint, 'progress'),
          detail:
            currentStage.latestProgressNote?.recommendedNextActions[index] ??
            `阶段反馈显示「${weakPoint}」还需要继续补强，建议先复述、再举例、最后自检。`,
          href: buildStudentTutorHref({ launch: 'weak-point', topic: weakPoint }),
          id: `progress-${index + 1}`,
          itemKey: createStudentReviewItemKey(weakPoint),
          priority: 'medium',
          reviewSchedule: getReviewSchedule('medium', 'progress'),
          status: 'active',
          statusUpdatedAt: null,
          source: 'progress',
          title: `阶段复习：${weakPoint}`,
        },
        weakPoint,
      );
    });
  }

  memory.weakPoints.forEach((weakPoint, index) => {
    pushItem(
      {
        actionLabel: '回看薄弱点',
        causeTag: inferReviewCauseTag(weakPoint, 'memory'),
        detail: `长期学习记录里仍保留「${weakPoint}」，建议安排一次短复盘，确认它已经不再反复卡住。`,
        href: buildStudentTutorHref({ launch: 'weak-point', topic: weakPoint }),
        id: `memory-${index + 1}`,
        itemKey: createStudentReviewItemKey(weakPoint),
        priority: 'low',
        reviewSchedule: getReviewSchedule('low', 'memory'),
        status: 'active',
        statusUpdatedAt: null,
        source: 'memory',
        title: `长期薄弱点：${weakPoint}`,
      },
      weakPoint,
    );
  });

  return checklist
    .sort((left, right) => {
      const priorityDelta = getPriorityRank(right.priority) - getPriorityRank(left.priority);
      if (priorityDelta !== 0) {
        return priorityDelta;
      }

      return left.title.localeCompare(right.title, 'zh-CN');
    })
    .slice(0, 6);
}

export function applyStudentReviewItemStates(
  items: StudentReviewChecklistItem[],
  stateMap: StudentReviewItemStateMap,
) {
  return items.map((item) => {
    const state = stateMap[item.itemKey];

    return {
      ...item,
      status: state?.status ?? 'active',
      statusUpdatedAt: state?.updatedAt ?? null,
    } satisfies StudentReviewChecklistItem;
  });
}
