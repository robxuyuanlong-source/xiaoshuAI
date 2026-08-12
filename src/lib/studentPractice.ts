import {
  getCurrentLearningPlanStage,
  type LearningPlan,
} from './learningPlan.ts';
import type { LearningMemory } from './learningMemory.ts';
import {
  filterCompletedStudentReviewTopics,
  type StudentReviewItemStateMap,
} from './studentReview.ts';
import { buildStudentTutorHref } from './studentTutorHref.ts';

export interface StudentPracticeTask {
  cta: string;
  description: string;
  href: string;
  id: string;
  title: string;
}

export interface StudentExerciseDrill {
  id: string;
  prompt: string;
}

export interface StudentExerciseMode {
  description: string;
  drills: StudentExerciseDrill[];
  id: string;
  title: string;
}

export function buildStudentPracticeTasks(
  plan: LearningPlan | null,
  memory: LearningMemory,
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentPracticeTask[] {
  const currentStage = getCurrentLearningPlanStage(plan);
  const latestProgressNote = currentStage?.latestProgressNote ?? null;

  if (!currentStage) {
    return [
      {
        cta: '去选知识点',
        description: memory.recentGoals[0]
          ? `围绕「${memory.recentGoals[0]}」先在学生首页选对应知识点生成计划，再按阶段安排练习。`
          : '先去学生首页选一个年级知识点生成计划，再回来做阶段练习。',
        href: '/student',
        id: 'create-plan',
        title: '先选知识点生成计划',
      },
      {
        cta: '先做一轮诊断',
        description: '如果你还不清楚自己该从哪开始，可以先去学生端导学里让 AI 出 3 道诊断题。',
        href: buildStudentTutorHref({ launch: 'diagnose' }),
        id: 'diagnose',
        title: '做一次起点诊断',
      },
    ];
  }

  const tasks: StudentPracticeTask[] = [];

  if (currentStage.latestAssessment && !currentStage.latestAttempt) {
    tasks.push({
      cta: '继续测评',
      description: '当前阶段已经生成测评，可以直接在学生端完成这一阶段的练习与检查。',
      href: '/student/practice',
      id: 'continue-assessment',
      title: `完成 ${currentStage.title} 测评`,
    });
  } else if (currentStage.latestAttempt) {
    tasks.push({
      cta: '针对性复习',
      description:
        currentStage.latestAttempt.evaluation.nextActions[0] ??
        currentStage.latestAttempt.evaluation.summary,
      href: '/student/practice',
      id: 'review-latest-attempt',
      title:
        currentStage.latestAttempt.result === 'pass'
          ? `复盘 ${currentStage.title}`
          : `补强 ${currentStage.title}`,
    });
  } else if (latestProgressNote) {
    tasks.push({
      cta: '按反馈练习',
      description:
        latestProgressNote.recommendedNextActions[0] ?? latestProgressNote.summary,
      href: '/student/practice',
      id: 'follow-progress-note',
      title: `按反馈补强 ${currentStage.title}`,
    });
  } else {
    tasks.push({
      cta: '继续当前阶段',
      description:
        currentStage.studyActions[0] ??
        '进入学生端练习区继续这个阶段的练习与检查。',
      href: buildStudentTutorHref({ launch: 'current-stage' }),
      id: 'continue-stage',
      title: `继续 ${currentStage.title}`,
    });
  }

  tasks.push({
    cta: '查看阶段目标',
    description: currentStage.objectives.map((objective) => objective.title).join('；'),
    href: '/student/tasks',
    id: 'review-goals',
    title: '回看阶段目标',
  });

  const highlightedWeakPoint =
    filterCompletedStudentReviewTopics(
      latestProgressNote?.weakPoints ?? memory.weakPoints,
      reviewItemStateMap,
    )[0] ?? null;

  if (highlightedWeakPoint) {
    tasks.push({
      cta: '围绕卡点练习',
      description: `当前最值得优先练的是「${highlightedWeakPoint}」。`,
      href: buildStudentTutorHref({
        launch: 'weak-point',
        topic: highlightedWeakPoint,
      }),
      id: 'review-weak-point',
      title: '针对薄弱点练习',
    });
  }

  return tasks.slice(0, 4);
}

function toDrills(modeId: string, prompts: string[]) {
  return prompts.slice(0, 3).map((prompt, index) => ({
    id: `${modeId}-${index + 1}`,
    prompt,
  }));
}

export function buildStudentExerciseModes(
  plan: LearningPlan | null,
  memory: LearningMemory,
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentExerciseMode[] {
  const currentStage = getCurrentLearningPlanStage(plan);
  const latestAttempt = currentStage?.latestAttempt ?? null;
  const latestProgressNote = currentStage?.latestProgressNote ?? null;
  const firstWeakPoint =
    filterCompletedStudentReviewTopics(
      latestProgressNote?.weakPoints ?? memory.weakPoints,
      reviewItemStateMap,
    )[0] ?? null;
  const firstObjective = currentStage?.objectives[0]?.title ?? '当前阶段核心概念';
  const foundationalPrompts =
    currentStage?.prerequisites.length
      ? currentStage.prerequisites.map((item) => `先用自己的话复述「${item}」和当前阶段的关系。`)
      : [`先解释「${firstObjective}」在解决什么问题。`];
  const weakPointPrompts =
    latestAttempt?.evaluation.objectives
      .flatMap((objective) =>
        filterCompletedStudentReviewTopics(objective.gaps, reviewItemStateMap).map(
          (gap) => `围绕「${gap}」写一个最小例子并自检。`,
        ),
      )
      .slice(0, 3) ??
    filterCompletedStudentReviewTopics(
      latestProgressNote?.weakPoints ?? [],
      reviewItemStateMap,
    )
      .map((point) => `围绕「${point}」先写一个最小例子，再补一句你会怎样自检。`)
      .slice(0, 3) ??
    [];
  const selfCheckPrompts =
    latestProgressNote?.recommendedNextActions.length
      ? latestProgressNote.recommendedNextActions
          .map((action) => `围绕这条建议做一次自检：${action}`)
          .slice(0, 3)
      : currentStage?.objectives.map(
          (objective) => `不看答案，尝试独立完成「${objective.title}」相关的一题变式。`,
        ) ?? [];

  const modes: StudentExerciseMode[] = [
    {
      description: '先把前置概念和当前阶段的核心问题说清楚，再进入更复杂的推导或题目。',
      drills: toDrills('foundation', foundationalPrompts),
      id: 'foundation',
      title: '基础巩固',
    },
    {
      description: firstWeakPoint
        ? `优先围绕当前卡点「${firstWeakPoint}」做小步快跑的专项练习。`
        : '如果没有显式卡点，就优先围绕最近一次测评暴露出的 gaps 做专项复盘。',
      drills: toDrills(
        'weak-point',
        weakPointPrompts.length > 0
          ? weakPointPrompts
          : [
              firstWeakPoint
                ? `围绕「${firstWeakPoint}」各写一个“会做”和“不会做”的例子。`
                : '选当前阶段最容易混淆的一步，写下为什么容易错。',
            ],
      ),
      id: 'weak-point',
      title: '薄弱点专项',
    },
    {
      description: '在正式提交阶段测评前，先用自检题确认你已经能独立表达关键思路。',
      drills: toDrills('self-check', selfCheckPrompts),
      id: 'self-check',
      title: '测评前自检',
    },
  ];

  return modes.filter((mode) => mode.drills.length > 0);
}

export function buildStudentRecoveryModes(
  plan: LearningPlan | null,
  memory: LearningMemory,
  reviewItemStateMap: StudentReviewItemStateMap = {},
): StudentExerciseMode[] {
  const currentStage = getCurrentLearningPlanStage(plan);
  const latestAttempt = currentStage?.latestAttempt ?? null;
  const latestProgressNote = currentStage?.latestProgressNote ?? null;

  if (latestAttempt?.evaluation.objectives.length) {
    const modes = latestAttempt.evaluation.objectives
      .map((objective) => ({
        ...objective,
        gaps: filterCompletedStudentReviewTopics(objective.gaps, reviewItemStateMap),
      }))
      .filter((objective) => objective.gaps.length > 0)
      .map((objective) => ({
        description: `围绕「${objective.title}」里暴露出的具体 gaps 做逐条补强，再回到阶段测评里验证。`,
        drills: toDrills(
          `recovery-${objective.objectiveId}`,
          objective.gaps.map(
            (gap) => `针对「${gap}」先写出一个最小例子，再说明你会怎样避免再次犯错。`,
          ),
        ),
        id: `recovery-${objective.objectiveId}`,
        title: `补强：${objective.title}`,
      }))
      .filter((mode) => mode.drills.length > 0);

    if (modes.length > 0) {
      return modes.slice(0, 3);
    }
  }

  const filteredProgressWeakPoints = filterCompletedStudentReviewTopics(
    latestProgressNote?.weakPoints ?? [],
    reviewItemStateMap,
  );

  if (filteredProgressWeakPoints.length) {
    return [
      {
        description: '没有最新测评 gaps 时，先沿着阶段进度判断里最明确的卡点逐条补强。',
        drills: toDrills(
          'progress-recovery',
          filteredProgressWeakPoints.map(
            (point) => `围绕「${point}」写一个最小例子，再说明下一次你准备怎样检查自己是否真的理解。`,
          ),
        ),
        id: 'progress-recovery',
        title: '按阶段反馈补强',
      },
    ];
  }

  const filteredMemoryWeakPoints = filterCompletedStudentReviewTopics(
    memory.weakPoints,
    reviewItemStateMap,
  );

  if (filteredMemoryWeakPoints.length > 0) {
    return [
      {
        description: '还没有形成最新测评 gaps 时，先围绕长期记忆中的薄弱点做专项补强。',
        drills: toDrills(
          'memory-recovery',
          filteredMemoryWeakPoints.map(
            (point) => `围绕「${point}」写一个会做的例子、一个不会做的例子，并总结区别。`,
          ),
        ),
        id: 'memory-recovery',
        title: '按薄弱点补强',
      },
    ];
  }

  return [];
}
