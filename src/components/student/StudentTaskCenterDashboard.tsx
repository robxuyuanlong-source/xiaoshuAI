import Link from 'next/link';
import StudentDashboardHero, { StudentHeroMetric } from './StudentDashboardHero';
import StudentPracticeProgressPanel from './StudentPracticeProgressPanel';
import StudentReviewActionSteps from './StudentReviewActionSteps';
import StudentReviewChecklist from './StudentReviewChecklist';
import StudentTutorActionGrid from './StudentTutorActionGrid';
import StudentTutorSessionRail from './StudentTutorSessionRail';
import StudentPracticeTaskRail from './StudentPracticeTaskRail';
import StudentTaskPlanDangerZone from './StudentTaskPlanDangerZone';
import type { AppUser } from '@/lib/authTypes';
import type { ChatSessionListItem } from '@/lib/chatSessions';
import { getCurrentLearningPlanStage, type LearningPlan } from '@/lib/learningPlan';
import type { LearningMemory } from '@/lib/learningMemory';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import {
  applyStudentReviewItemStates,
  buildStudentReportMetrics,
  buildStudentReportTutorLinks,
  buildStudentReviewActionSteps,
  buildStudentReviewChecklist,
  type StudentReviewItemStateMap,
} from '@/lib/studentPortal';
import {
  buildStudentExerciseModes,
  buildStudentPracticeTasks,
  buildStudentRecoveryModes,
} from '@/lib/studentPractice';
import { buildStudentPracticeHref } from '@/lib/studentPracticeHref';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';

interface StudentTaskCenterDashboardProps {
  currentUser: AppUser;
  learningMemory: LearningMemory;
  learningPlan: LearningPlan | null;
  recentSessions: ChatSessionListItem[];
  reviewItemStateMap: StudentReviewItemStateMap;
  studentTheme: StudentAgeTheme;
}

function getHighlightedWeakPoint(plan: LearningPlan | null, memory: LearningMemory) {
  return (
    plan?.stages.find((stage) => stage.latestProgressNote?.weakPoints.length)?.latestProgressNote?.weakPoints[0] ??
    memory.weakPoints[0] ??
    null
  );
}

export default function StudentTaskCenterDashboard({
  currentUser,
  learningMemory,
  learningPlan,
  recentSessions,
  reviewItemStateMap,
  studentTheme,
}: StudentTaskCenterDashboardProps) {
  const currentStage = getCurrentLearningPlanStage(learningPlan);
  const metrics = buildStudentReportMetrics(learningPlan, learningMemory, recentSessions);
  const reviewChecklist = applyStudentReviewItemStates(
    buildStudentReviewChecklist(learningPlan, learningMemory, recentSessions),
    reviewItemStateMap,
  );
  const activeReviewChecklist = reviewChecklist.filter((item) => item.status !== 'completed');
  const reviewActionSteps = buildStudentReviewActionSteps(
    learningPlan,
    activeReviewChecklist,
  );
  const practiceTasks = buildStudentPracticeTasks(
    learningPlan,
    learningMemory,
    reviewItemStateMap,
  );
  const tutorLinks = buildStudentReportTutorLinks(
    learningPlan,
    learningMemory,
    recentSessions,
    reviewItemStateMap,
  );
  const dailyModes = buildStudentExerciseModes(
    learningPlan,
    learningMemory,
    reviewItemStateMap,
  );
  const recoveryModes = buildStudentRecoveryModes(
    learningPlan,
    learningMemory,
    reviewItemStateMap,
  );
  const highlightedWeakPoint = getHighlightedWeakPoint(learningPlan, learningMemory);
  const primaryHref = currentStage
    ? buildStudentTutorHref({ launch: 'current-stage' })
    : buildStudentTutorHref({ launch: 'diagnose' });
  const practiceHref = highlightedWeakPoint
    ? buildStudentPracticeHref({
        focus: 'recovery',
        source: 'report',
        topic: highlightedWeakPoint,
      })
    : buildStudentPracticeHref({ focus: 'assessment', source: 'report' });
  const fallbackSpotlightDescription = highlightedWeakPoint
    ? `先围绕「${highlightedWeakPoint}」补一个最小例子，再回到阶段任务。`
    : '先完成一小段导学或阶段检查，系统会继续沉淀更明确的下一步。';
  const spotlightDescription =
    currentStage?.latestProgressNote?.summary ??
    currentStage?.latestAttempt?.evaluation.summary ??
    fallbackSpotlightDescription;
  const isSenior = studentTheme === 'senior';
  const heroDescription = isSenior
    ? '把导学、练习、复盘和进度集中成学习工作台，优先处理当前目标、卡点和复盘动作。'
    : '把导学、练习和个人报告收拢成一张任务台。你不用先判断去哪个页面，只要按这里的顺序继续做。';
  const heroTitle = isSenior ? '学习工作台' : '学习任务';

  return (
    <div className="space-y-6">
      <StudentDashboardHero
        actions={
          <>
            <Link
              className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold"
              href={primaryHref}
            >
              {currentStage
                ? isSenior
                  ? '继续阶段任务'
                  : '继续当前阶段'
                : '做起点诊断'}
            </Link>
            <Link
              className="claude-button-secondary rounded-full px-5 py-3 text-sm"
              href={practiceHref}
            >
              {highlightedWeakPoint ? '先补当前卡点' : '完成阶段检查'}
            </Link>
          </>
        }
        badge={
          activeReviewChecklist.length > 0
            ? `${activeReviewChecklist.length} 个待处理项`
            : '任务节奏稳定'
        }
        description={heroDescription}
        eyebrow={isSenior ? 'Learning Desk' : 'Student Tasks'}
        footer={
          <div className="flex flex-wrap gap-3">
            {metrics.slice(0, 3).map((metric) => (
              <StudentHeroMetric
                detail={metric.detail}
                key={metric.label}
                label={metric.label}
                value={metric.value}
              />
            ))}
          </div>
        }
        spotlightDescription={spotlightDescription}
        spotlightLabel="今天先做"
        spotlightTitle={
          highlightedWeakPoint
            ? `处理卡点：${highlightedWeakPoint}`
            : currentStage
              ? `继续 ${currentStage.title}`
              : '建立第一份学习任务'
        }
        title={heroTitle}
      />

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="claude-card rounded-[2rem] p-6">
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            当前阶段任务
          </p>
          <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
            {currentStage
              ? currentStage.description
              : '还没有学习计划时，先做起点诊断或回到首页选择知识点生成计划。'}
          </p>
          {currentStage ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {currentStage.objectives.map((objective) => (
                <span
                  className="claude-pill rounded-full px-3 py-1.5 text-xs"
                  key={objective.id}
                >
                  {objective.title}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold"
              href={primaryHref}
            >
              {currentStage ? '进入阶段导学' : '做起点诊断'}
            </Link>
            <Link
              className="claude-button-secondary rounded-full px-5 py-3 text-sm"
              href="/student"
            >
              回到学习首页
            </Link>
          </div>
        </div>

        <div className="claude-card rounded-[2rem] p-6">
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            快捷导学入口
          </p>
          <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
            系统会优先把当前阶段、卡点、复盘目标和最近记录整理成可点击动作。
          </p>
          <StudentTutorActionGrid
            cards={tutorLinks.actionCards}
            description="如果不确定从哪里继续，优先点第一个入口。"
            title="任务入口"
          />
        </div>
      </section>

      <StudentPracticeTaskRail tasks={practiceTasks} />
      <StudentReviewActionSteps steps={reviewActionSteps} />
      <StudentPracticeProgressPanel
        dailyModes={dailyModes}
        dailyTutorHref={buildStudentTutorHref({ launch: 'current-stage' })}
        recoveryModes={recoveryModes}
        recoveryTutorHref={
          highlightedWeakPoint
            ? buildStudentTutorHref({ launch: 'weak-point', topic: highlightedWeakPoint })
            : buildStudentTutorHref({ launch: 'current-stage' })
        }
        userId={currentUser.id}
      />
      <StudentReviewChecklist items={reviewChecklist} />
      <StudentTutorSessionRail sessions={tutorLinks.relatedSessions} />

      <StudentTaskPlanDangerZone
        planId={learningPlan?.id ?? null}
        planTitle={learningPlan?.title ?? null}
      />
    </div>
  );
}
