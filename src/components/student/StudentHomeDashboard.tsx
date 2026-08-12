'use client';

import type { AppUser } from '@/lib/authTypes';
import type { ChatSessionListItem } from '@/lib/chatSessions';
import type { LearningMemory } from '@/lib/learningMemory';
import {
  getCurrentLearningPlanStage,
  type LearningPlan,
} from '@/lib/learningPlan';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import { buildStudentHomeTutorLinks } from '@/lib/studentHome';
import type { StudentReviewItemStateMap } from '@/lib/studentReview';
import type { LearningDiagnosis } from '@/lib/learningDiagnosis';
import type { AgentWorkflowEvent } from '@/lib/serverAgentWorkflowStore';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';
import StudentHomeArchiveDetails from './StudentHomeArchiveDetails';
import {
  ReminderCard,
  SupportCard,
  TodayTaskCard,
} from './StudentHomeTodayTask';
import {
  getStudentHomePracticeHref,
  getStudentHomeWeakPointTopics,
} from './studentHomeDashboardHelpers';
import LearningCyclePanel from './LearningCyclePanel';

interface StudentHomeDashboardProps {
  currentUser: AppUser;
  isPlanBusy?: boolean;
  learningMemory: LearningMemory;
  learningDiagnosis: LearningDiagnosis | null;
  learningPlan: LearningPlan | null;
  onCreatePlan?: (knowledgePointId?: string) => void;
  planFeedback?: string;
  recentSessions: ChatSessionListItem[];
  reviewItemStateMap: StudentReviewItemStateMap;
  studentTheme: StudentAgeTheme;
  workflowEvents: AgentWorkflowEvent[];
}

export default function StudentHomeDashboard({
  currentUser,
  isPlanBusy,
  learningMemory,
  learningDiagnosis,
  learningPlan,
  onCreatePlan,
  planFeedback,
  recentSessions,
  reviewItemStateMap,
  studentTheme,
  workflowEvents,
}: StudentHomeDashboardProps) {
  const currentStage = getCurrentLearningPlanStage(learningPlan);
  const tutorLinks = buildStudentHomeTutorLinks(
    learningPlan,
    learningMemory,
    recentSessions,
    reviewItemStateMap,
  );
  const primaryHref =
    tutorLinks.actionCards.find((card) => card.id === 'current-stage')?.href ??
    buildStudentTutorHref({ launch: currentStage ? 'current-stage' : 'diagnose' });
  const weakPoints = getStudentHomeWeakPointTopics(
    currentStage,
    learningMemory,
    reviewItemStateMap,
  );
  const practiceHref = getStudentHomePracticeHref({
    currentStage,
    memory: learningMemory,
    weakPoints,
  });

  if (!currentStage) {
    return (
      <>
        <TodayTaskCard
          currentStage={null}
          isPlanBusy={isPlanBusy}
          learningPlan={learningPlan}
          onCreatePlan={onCreatePlan}
          planFeedback={planFeedback}
          practiceHref={practiceHref}
          primaryHref={primaryHref}
          studentTheme={studentTheme}
        />
        <LearningCyclePanel
          diagnosis={learningDiagnosis}
          events={workflowEvents}
          plan={learningPlan}
        />
      </>
    );
  }

  return (
    <>
      <TodayTaskCard
        currentStage={currentStage}
        isPlanBusy={isPlanBusy}
        learningPlan={learningPlan}
        onCreatePlan={onCreatePlan}
        planFeedback={planFeedback}
        practiceHref={practiceHref}
        primaryHref={primaryHref}
        studentTheme={studentTheme}
      />

      <LearningCyclePanel
        diagnosis={learningDiagnosis}
        events={workflowEvents}
        plan={learningPlan}
      />

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <SupportCard
          currentStage={currentStage}
          learningMemory={learningMemory}
          practiceHref={practiceHref}
          studentTheme={studentTheme}
          weakPoints={weakPoints}
        />
        <ReminderCard
          currentStage={currentStage}
          currentUser={currentUser}
          studentTheme={studentTheme}
        />
      </section>

      {studentTheme === 'junior' ? null : (
        <StudentHomeArchiveDetails
          learningMemory={learningMemory}
          learningPlan={learningPlan}
          relatedSessions={tutorLinks.relatedSessions}
        />
      )}
    </>
  );
}
