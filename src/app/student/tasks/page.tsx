import StudentOnboardingDialog from '@/components/student/StudentOnboardingDialog';
import StudentPortalNav from '@/components/student/StudentPortalNav';
import StudentTaskCenterDashboard from '@/components/student/StudentTaskCenterDashboard';
import { requireCurrentUser } from '@/lib/authSession';
import { listUserChatSessionListItems } from '@/lib/serverChatSessionStore';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import { readStudentReviewItemStateMap } from '@/lib/serverStudentReviewItemStateStore';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';
import {
  getStudentAgeThemeClassName,
} from '@/lib/studentAgeTheme';

export default async function StudentTasksPage() {
  const currentUser = await requireCurrentUser('/student/tasks');
  const studentTheme = 'senior' as const;
  const [learningMemory, learningPlan, recentSessions, reviewItemStateMap] = await Promise.all([
    readServerLearningMemory(getUserMemoryOwnerKey(currentUser.id)),
    readLatestLearningPlan(currentUser.id),
    listUserChatSessionListItems(currentUser.id),
    readStudentReviewItemStateMap(currentUser.id),
  ]);

  return (
    <main
      className={[
        'theme-shell-student min-h-screen px-4 py-10 sm:px-6 lg:px-8',
        getStudentAgeThemeClassName(studentTheme),
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <StudentPortalNav active="tasks" studentTheme={studentTheme} />
        <StudentTaskCenterDashboard
          currentUser={currentUser}
          learningMemory={learningMemory}
          learningPlan={learningPlan}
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
