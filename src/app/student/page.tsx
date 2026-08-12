import StudentHomeExperience from '@/components/student/StudentHomeExperience';
import StudentOnboardingDialog from '@/components/student/StudentOnboardingDialog';
import StudentPortalNav from '@/components/student/StudentPortalNav';
import { requireCurrentUser } from '@/lib/authSession';
import { listUserChatSessionListItems } from '@/lib/serverChatSessionStore';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import { readLatestLearningDiagnosis } from '@/lib/serverLearningDiagnosisStore';
import { listAgentWorkflowEvents } from '@/lib/serverAgentWorkflowStore';
import { readStudentReviewItemStateMap } from '@/lib/serverStudentReviewItemStateStore';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import {
  getStudentAgeThemeClassName,
} from '@/lib/studentAgeTheme';

export default async function StudentPage() {
  const currentUser = await requireCurrentUser('/student');
  const studentTheme = 'senior' as const;
  const [learningMemory, learningPlan, learningDiagnosis, workflowEvents, recentSessions, reviewItemStateMap] = await Promise.all([
    readServerLearningMemory(getUserMemoryOwnerKey(currentUser.id)),
    readLatestLearningPlan(currentUser.id),
    readLatestLearningDiagnosis(currentUser.id),
    listAgentWorkflowEvents(currentUser.id, 12),
    listUserChatSessionListItems(currentUser.id),
    readStudentReviewItemStateMap(currentUser.id),
  ]);

  return (
    <>
      <main
        className={[
          'theme-shell-student min-h-screen px-4 py-10 sm:px-6 lg:px-8',
          getStudentAgeThemeClassName(studentTheme),
        ].join(' ')}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          <StudentPortalNav active="home" studentTheme={studentTheme} />
          <StudentHomeExperience
            currentUser={currentUser}
            learningMemory={learningMemory}
            learningDiagnosis={learningDiagnosis}
            workflowEvents={workflowEvents}
            learningPlan={learningPlan}
            recentSessions={recentSessions.slice(0, 4)}
            reviewItemStateMap={reviewItemStateMap}
            studentTheme={studentTheme}
          />
        </div>
      </main>
      {currentUser.role !== 'admin' ? (
        <StudentOnboardingDialog currentUser={currentUser} />
      ) : null}
    </>
  );
}
