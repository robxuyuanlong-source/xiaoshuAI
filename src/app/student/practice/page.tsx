import StudentOnboardingDialog from '@/components/student/StudentOnboardingDialog';
import StudentPortalNav from '@/components/student/StudentPortalNav';
import StudentPracticeDashboard from '@/components/student/StudentPracticeDashboard';
import { requireCurrentUser } from '@/lib/authSession';
import { listUserChatSessionListItems } from '@/lib/serverChatSessionStore';
import { normalizeStudentPracticeFocus } from '@/lib/studentPracticeHref';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import { readStudentReviewItemStateMap } from '@/lib/serverStudentReviewItemStateStore';
import { runAgentTool } from '@/lib/serverAgentWorkflowStore';
import {
  getStudentAgeThemeClassName,
} from '@/lib/studentAgeTheme';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';

export default async function StudentPracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    focus?: string | string[];
    source?: string | string[];
    topic?: string | string[];
  }>;
}) {
  const currentUser = await requireCurrentUser('/student/practice');
  const studentTheme = 'senior' as const;
  const [learningMemory, learningPlan, recentSessions, reviewItemStateMap, resolvedSearchParams] = await Promise.all([
    readServerLearningMemory(getUserMemoryOwnerKey(currentUser.id)),
    readLatestLearningPlan(currentUser.id),
    listUserChatSessionListItems(currentUser.id),
    readStudentReviewItemStateMap(currentUser.id),
    searchParams,
  ]);
  const initialFocusSection = normalizeStudentPracticeFocus(resolvedSearchParams.focus);
  const initialFocusTopic = Array.isArray(resolvedSearchParams.topic)
    ? resolvedSearchParams.topic[0]
    : resolvedSearchParams.topic;
  const initialFocusSource = Array.isArray(resolvedSearchParams.source)
    ? resolvedSearchParams.source[0]
    : resolvedSearchParams.source;
  await runAgentTool({
    execute: async () => ({
      focus: initialFocusSection,
      topic: initialFocusTopic ?? null,
    }),
    payload: { focus: initialFocusSection, source: initialFocusSource ?? null },
    step: 'practicing',
    toolName: 'practice.create',
    userId: currentUser.id,
    workflowType: 'learning_cycle',
  });

  return (
    <main
      className={[
        'theme-shell-student min-h-screen px-4 py-10 sm:px-6 lg:px-8',
        getStudentAgeThemeClassName(studentTheme),
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <StudentPortalNav active="tasks" studentTheme={studentTheme} />
        <StudentPracticeDashboard
          currentUser={currentUser}
          initialFocusSection={initialFocusSection}
          initialFocusSource={
            initialFocusSource === 'report' || initialFocusSource === 'review-plan'
              ? initialFocusSource
              : null
          }
          initialFocusTopic={
            typeof initialFocusTopic === 'string' && initialFocusTopic.trim()
              ? initialFocusTopic.trim()
              : null
          }
          initialPlan={learningPlan}
          learningMemory={learningMemory}
          recentSessions={recentSessions.slice(0, 4)}
          reviewItemStateMap={reviewItemStateMap}
          studentTheme={studentTheme}
        />
      </div>
      {currentUser.role !== 'admin' ? (
        <StudentOnboardingDialog currentUser={currentUser} />
      ) : null}
    </main>
  );
}
