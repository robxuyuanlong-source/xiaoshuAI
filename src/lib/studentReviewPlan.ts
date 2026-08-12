import { getCurrentLearningPlanStage, type LearningPlan } from './learningPlan.ts';
import { buildStudentPracticeHref } from './studentPracticeHref.ts';
import type { StudentReviewChecklistItem } from './studentReview.ts';

export interface StudentReviewPlanBlock {
  description: string;
  estimatedMinutes: number;
  id: string;
  items: StudentReviewChecklistItem[];
  title: string;
}

export interface StudentReviewActionStep {
  actionLabel: string;
  detail: string;
  estimatedMinutes: number;
  href: string;
  id: string;
  title: string;
}

function estimateReviewMinutes(items: StudentReviewChecklistItem[]) {
  return items.reduce((sum, item) => {
    switch (item.priority) {
      case 'high':
        return sum + 15;
      case 'medium':
        return sum + 10;
      default:
        return sum + 8;
    }
  }, 0);
}

function createReviewPlanBlock(
  id: string,
  title: string,
  description: string,
  items: StudentReviewChecklistItem[],
) {
  return {
    description,
    estimatedMinutes: estimateReviewMinutes(items),
    id,
    items,
    title,
  } satisfies StudentReviewPlanBlock;
}

export function buildStudentReviewPlan(
  checklist: StudentReviewChecklistItem[],
) {
  const todayItems = checklist.filter((item) => item.reviewSchedule === '今天回看');
  const nearTermItems = checklist.filter(
    (item) =>
      item.reviewSchedule === '24 小时内' || item.reviewSchedule === '3 天内复盘',
  );
  const weeklyItems = checklist.filter((item) => item.reviewSchedule === '本周回看');
  const blocks: StudentReviewPlanBlock[] = [];

  if (todayItems.length > 0) {
    blocks.push(
      createReviewPlanBlock(
        'today',
        '今日复习块',
        '优先处理刚在测评里暴露出的高风险问题，先补最关键的一步，再马上回测。',
        todayItems,
      ),
    );
  }

  if (nearTermItems.length > 0) {
    blocks.push(
      createReviewPlanBlock(
        'near-term',
        '接下来 3 天',
        '把阶段反馈和近期测评里接近通过但还不稳的点安排成下一轮短复盘，避免理解再次滑掉。',
        nearTermItems,
      ),
    );
  }

  if (weeklyItems.length > 0) {
    blocks.push(
      createReviewPlanBlock(
        'weekly',
        '本周回看',
        '把长期薄弱点安排成轻量复盘，确认它们已经从“会卡住”变成“能稳定回忆”。',
        weeklyItems,
      ),
    );
  }

  return blocks;
}

function trimReviewTitle(title: string) {
  return title.replace(/^(复习：|阶段复习：|长期薄弱点：)/, '').trim();
}

function estimateStepMinutes(item: StudentReviewChecklistItem) {
  switch (item.priority) {
    case 'high':
      return 15;
    case 'medium':
      return 10;
    default:
      return 8;
    }
}

export function buildStudentReviewActionSteps(
  plan: LearningPlan | null,
  checklist: StudentReviewChecklistItem[],
) {
  const currentStage = getCurrentLearningPlanStage(plan);
  const steps: StudentReviewActionStep[] = [];
  const topItem = checklist[0] ?? null;
  const nextItem = checklist.find((item) => item.id !== topItem?.id) ?? null;

  if (topItem) {
    steps.push({
      actionLabel: '进入专项补强流',
      detail: `${topItem.detail} 进入练习页后，先从专项补强流开始。`,
      estimatedMinutes: estimateStepMinutes(topItem),
      href: buildStudentPracticeHref({
        focus: 'recovery',
        source: 'report',
        topic: trimReviewTitle(topItem.title),
      }),
      id: `review-step-${topItem.id}`,
      title: `先补：${trimReviewTitle(topItem.title)}`,
    });
  }

  if (nextItem) {
    steps.push({
      actionLabel: '进入日常练习',
      detail: `${nextItem.detail} 进入练习页后，先完成和这个点最相关的基础巩固或自检块。`,
      estimatedMinutes: estimateStepMinutes(nextItem),
      href: buildStudentPracticeHref({
        focus: nextItem.priority === 'high' ? 'recovery' : 'daily',
        source: 'review-plan',
        topic: trimReviewTitle(nextItem.title),
      }),
      id: `review-step-${nextItem.id}`,
      title: `再巩固：${trimReviewTitle(nextItem.title)}`,
    });
  } else if (currentStage?.latestProgressNote?.recommendedNextActions[0]) {
    steps.push({
      actionLabel: '进入日常练习',
      detail: `${currentStage.latestProgressNote.recommendedNextActions[0]} 进入练习页后，先做一轮日常练习模式。`,
      estimatedMinutes: 10,
      href: buildStudentPracticeHref({
        focus: 'daily',
        source: 'review-plan',
        topic: currentStage.title,
      }),
      id: 'review-step-follow-stage',
      title: '再做一轮阶段巩固',
    });
  }

  if (currentStage?.latestAssessment) {
    steps.push({
      actionLabel: currentStage.latestAttempt ? '回到测评' : '打开测评',
      detail: currentStage.latestAttempt
        ? '补强后回到阶段测评，再检查这轮复习是不是已经真正生效。'
        : '把刚完成的复习收束到一次正式检查里，确认自己已经不再卡住。',
      estimatedMinutes: currentStage.latestAttempt ? 12 : 15,
      href: buildStudentPracticeHref({
        focus: 'assessment',
        source: 'report',
      }),
      id: 'review-step-assessment',
      title: currentStage.latestAttempt ? '最后回到阶段测评' : '最后完成本阶段测评',
    });
  } else if (currentStage) {
    steps.push({
      actionLabel: '进入日常练习',
      detail: `围绕「${currentStage.objectives[0]?.title ?? currentStage.title}」做一道不看答案的小检查题，确认这轮复习已经补稳。`,
      estimatedMinutes: 8,
      href: buildStudentPracticeHref({
        focus: 'daily',
        source: 'report',
        topic: currentStage.objectives[0]?.title ?? currentStage.title,
      }),
      id: 'review-step-self-check',
      title: '最后做一次小自检',
    });
  }

  return steps.slice(0, 3);
}
