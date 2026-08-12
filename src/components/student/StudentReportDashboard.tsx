import Link from 'next/link';
import StudentDashboardHero, { StudentHeroMetric } from './StudentDashboardHero';
import StudentPracticeProgressPanel from './StudentPracticeProgressPanel';
import StudentReviewActionSteps from './StudentReviewActionSteps';
import StudentReviewChecklist from './StudentReviewChecklist';
import StudentReviewPlan from './StudentReviewPlan';
import StudentTutorActionGrid from './StudentTutorActionGrid';
import StudentTutorSessionRail from './StudentTutorSessionRail';
import type { AppUser } from '@/lib/authTypes';
import type { ChatSessionListItem } from '@/lib/chatSessions';
import type { LearningPlan } from '@/lib/learningPlan';
import type { LearningMemory } from '@/lib/learningMemory';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentReviewItemStateMap } from '@/lib/studentPortal';
import {
  applyStudentReviewItemStates,
  buildStudentReportHighlights,
  buildStudentReportMetrics,
  buildStudentReportTutorLinks,
  buildStudentReviewActionSteps,
  buildStudentReviewChecklist,
  buildStudentReviewPlan,
} from '@/lib/studentPortal';
import {
  buildStudentExerciseModes,
  buildStudentRecoveryModes,
} from '@/lib/studentPractice';
import { buildStudentPracticeHref } from '@/lib/studentPracticeHref';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';
import { formatJuniorTutorCopy } from '@/lib/studentTutorWorkspace';

interface StudentReportDashboardProps {
  currentUser: AppUser;
  learningMemory: LearningMemory;
  learningPlan: LearningPlan | null;
  recentSessions: ChatSessionListItem[];
  reviewItemStateMap: StudentReviewItemStateMap;
  studentTheme?: StudentAgeTheme;
}

export default function StudentReportDashboard({
  currentUser,
  learningMemory,
  learningPlan,
  recentSessions,
  reviewItemStateMap,
  studentTheme = 'teen',
}: StudentReportDashboardProps) {
  const isJunior = studentTheme === 'junior';
  const reportSectionClassName = studentTheme === 'senior'
    ? 'student-content-section'
    : 'claude-card rounded-[2rem] p-6';
  const metrics = buildStudentReportMetrics(
    learningPlan,
    learningMemory,
    recentSessions,
  );
  const highlights = buildStudentReportHighlights(
    learningPlan,
    learningMemory,
    recentSessions,
    reviewItemStateMap,
  );
  const tutorLinks = buildStudentReportTutorLinks(
    learningPlan,
    learningMemory,
    recentSessions,
    reviewItemStateMap,
  );
  const reviewChecklist = applyStudentReviewItemStates(
    buildStudentReviewChecklist(learningPlan, learningMemory, recentSessions),
    reviewItemStateMap,
  );
  const activeReviewChecklist = reviewChecklist.filter(
    (item) => item.status !== 'completed',
  );
  const reviewActionSteps = buildStudentReviewActionSteps(
    learningPlan,
    activeReviewChecklist,
  );
  const reviewPlan = buildStudentReviewPlan(activeReviewChecklist);
  const dailyModes = buildStudentExerciseModes(learningPlan, learningMemory);
  const recoveryModes = buildStudentRecoveryModes(learningPlan, learningMemory);
  const highlightedWeakPoint =
    learningPlan?.stages.find((stage) => stage.latestProgressNote?.weakPoints.length)?.latestProgressNote?.weakPoints[0] ??
    learningMemory.weakPoints[0] ??
    null;
  const leadHighlight = highlights[0] ?? null;
  const leadAction = tutorLinks.actionCards[0] ?? null;
  const displayTutorLinks =
    isJunior
      ? {
          actionCards: tutorLinks.actionCards.map((card) => ({
            ...card,
            title: formatJuniorTutorCopy(card.title),
            description: formatJuniorTutorCopy(card.description),
          })),
          relatedSessions: tutorLinks.relatedSessions.map((session) => ({
            ...session,
            badge:
              session.badge === '当前阶段'
                ? '这一关'
                : formatJuniorTutorCopy(session.badge),
            title: formatJuniorTutorCopy(session.title),
            preview: formatJuniorTutorCopy(session.preview),
          })),
        }
      : tutorLinks;
  const practiceHref = highlightedWeakPoint
    ? buildStudentPracticeHref({
        focus: 'recovery',
        source: 'report',
        topic: highlightedWeakPoint,
      })
    : buildStudentPracticeHref({
        focus: 'assessment',
        source: 'report',
      });

  return (
    <div className="space-y-6">
      <StudentDashboardHero
        actions={
          <>
            <Link
              className="claude-button-primary rounded-full px-5 py-3 text-sm font-semibold"
              href={leadAction?.href ?? buildStudentTutorHref({ launch: 'current-stage' })}
            >
              {leadAction
                ? isJunior
                  ? formatJuniorTutorCopy(leadAction.title)
                  : leadAction.title
                : isJunior
                  ? '回到这一关导学'
                  : '回到阶段导学'}
            </Link>
            <Link
              className="claude-button-secondary rounded-full px-5 py-3 text-sm"
              href={practiceHref}
            >
              {isJunior ? '打开练习小岛' : '打开练习中心'}
            </Link>
          </>
        }
        badge={
          activeReviewChecklist.length > 0
            ? `${activeReviewChecklist.length} 个${isJunior ? '小提醒' : '待处理项'}`
            : isJunior
              ? '这轮回看完成了'
              : '本轮复习已完成'
        }
        description={
          isJunior
            ? '把最近闯关、小提醒和下一步整理到一起，方便你知道接下来先补哪一步。'
            : '把阶段表现、复习清单和下一步动作压缩到一张报告里，让你在回顾结果时也能立刻知道下一步该补哪里。'
        }
        eyebrow={isJunior ? 'Learning Footprints' : 'Learning Report'}
        footer={
          <div className="flex flex-wrap gap-3">
            {metrics.slice(0, 3).map((metric) => (
              <StudentHeroMetric
                detail={isJunior ? formatJuniorTutorCopy(metric.detail) : metric.detail}
                key={metric.label}
                label={isJunior ? formatJuniorTutorCopy(metric.label) : metric.label}
                value={isJunior ? formatJuniorTutorCopy(metric.value) : metric.value}
              />
            ))}
          </div>
        }
        spotlightDescription={
          leadHighlight?.description ??
          (activeReviewChecklist.length > 0
            ? isJunior
              ? '先从小提醒里处理还不稳的地方，再回到小老师那里继续补一补。'
              : '优先从待复习清单里处理仍然不稳定的知识点，再回到导学继续补强。'
            : isJunior
              ? '现在没有新的小提醒，可以回去继续闯关或做小练习。'
              : '当前没有新的待处理项，可以回到导学或练习继续保持节奏。')
        }
        spotlightLabel={isJunior ? '现在最值得先做的事' : '当前最值得处理的事项'}
        spotlightTitle={
          leadHighlight?.title ??
          (activeReviewChecklist.length > 0
            ? isJunior
              ? '先处理小提醒'
              : '先处理待复习清单'
            : '保持当前节奏')
        }
        title={isJunior ? '学习小脚印' : '学习报告'}
      />

      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className={reportSectionClassName}>
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            {isJunior ? '这次闯关小概览' : '学习报告概览'}
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => (
              <article
                className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
                key={metric.label}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--claude-text-500)]">
                  {isJunior ? formatJuniorTutorCopy(metric.label) : metric.label}
                </p>
                <p className="mt-3 text-2xl font-semibold text-[var(--claude-text-100)]">
                  {isJunior ? formatJuniorTutorCopy(metric.value) : metric.value}
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                  {isJunior ? formatJuniorTutorCopy(metric.detail) : metric.detail}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className={reportSectionClassName}>
          <p className="text-sm font-semibold text-[var(--claude-text-100)]">
            {isJunior ? '这次最重要的小提醒' : '报告重点'}
          </p>
          <div className="mt-6 space-y-4">
            {highlights.map((highlight) => (
              <article
                className="rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4"
                key={highlight.title}
              >
                <p className="text-base font-semibold text-[var(--claude-text-100)]">
                  {isJunior ? formatJuniorTutorCopy(highlight.title) : highlight.title}
                </p>
                <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
                  {isJunior ? formatJuniorTutorCopy(highlight.description) : highlight.description}
                </p>
                {highlight.href && highlight.cta ? (
                  <Link
                    className="claude-button-secondary mt-4 inline-flex rounded-full px-4 py-2 text-sm"
                    href={highlight.href}
                  >
                    {isJunior ? formatJuniorTutorCopy(highlight.cta) : highlight.cta}
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <StudentReviewChecklist items={reviewChecklist} studentTheme={studentTheme} />
      <StudentReviewActionSteps steps={reviewActionSteps} studentTheme={studentTheme} />
      <StudentReviewPlan blocks={reviewPlan} studentTheme={studentTheme} />

      <div className={reportSectionClassName}>
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">
          {isJunior ? '回到最相关的小入口' : '回到最相关的导学入口'}
        </p>
        <p className="mt-3 text-sm leading-7 text-[var(--claude-text-500)]">
          {isJunior
            ? '这里不只看结果，也把最值得马上点回去继续的小入口和小脚印放在一起。'
            : '报告页不只看结果，也把最值得马上切回去的导学入口和相关记录放在一起，方便你直接继续补强。'}
        </p>
        <StudentTutorActionGrid
          cards={displayTutorLinks.actionCards}
          description={
            isJunior
              ? '这些入口会优先对齐这一关、卡住的地方和最近稳定下来的内容。'
              : '这些入口会优先对齐当前阶段、当前卡点和最近沉淀出来的稳定掌握内容。'
          }
          title={isJunior ? '继续这一关' : '报告页快捷导学'}
        />
      </div>

      <StudentTutorSessionRail
        sessions={displayTutorLinks.relatedSessions}
        studentTheme={studentTheme}
      />

      <StudentPracticeProgressPanel
        dailyModes={dailyModes}
        dailyTutorHref={buildStudentTutorHref({ launch: 'current-stage' })}
        recoveryModes={recoveryModes}
        recoveryTutorHref={
          highlightedWeakPoint
            ? buildStudentTutorHref({
                launch: 'weak-point',
                topic: highlightedWeakPoint,
              })
            : buildStudentTutorHref({ launch: 'current-stage' })
        }
        studentTheme={studentTheme}
        userId={currentUser.id}
      />
    </div>
  );
}
