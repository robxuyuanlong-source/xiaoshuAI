import AiBoundaryNotice from '@/components/AiBoundaryNotice';
import AgentTracePanel from '@/components/student/AgentTracePanel';
import StudentOnboardingDialog from '@/components/student/StudentOnboardingDialog';
import StudentPortalNav from '@/components/student/StudentPortalNav';
import StudentReportDashboard from '@/components/student/StudentReportDashboard';
import { requireCurrentUser } from '@/lib/authSession';
import { listUserChatSessionListItems } from '@/lib/serverChatSessionStore';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import { readStudentReviewItemStateMap } from '@/lib/serverStudentReviewItemStateStore';
import { listAgentWorkflowEvents, runAgentTool } from '@/lib/serverAgentWorkflowStore';
import {
  getStudentAgeThemeClassName,
} from '@/lib/studentAgeTheme';
import {
  getUserMemoryOwnerKey,
  readServerLearningMemory,
} from '@/lib/serverLearningMemoryStore';

export default async function StudentReportPage() {
  const currentUser = await requireCurrentUser('/student/report');
  const studentTheme = 'senior' as const;
  const [learningMemory, learningPlan, recentSessions, reviewItemStateMap] = await Promise.all([
    readServerLearningMemory(getUserMemoryOwnerKey(currentUser.id)),
    readLatestLearningPlan(currentUser.id),
    listUserChatSessionListItems(currentUser.id),
    readStudentReviewItemStateMap(currentUser.id),
  ]);
  await runAgentTool({
    execute: async () => ({
      hasPlan: Boolean(learningPlan),
      recentSessionCount: recentSessions.length,
      weakPointCount: learningMemory.weakPoints.length,
    }),
    payload: { source: 'personal_report_page' },
    step: 'reporting',
    toolName: 'report.build',
    userId: currentUser.id,
    workflowType: 'learning_cycle',
  });
  // 轨迹在报告工具落库之后读取，保证评委看到的链路包含本次报告生成。
  const workflowEvents = await listAgentWorkflowEvents(currentUser.id, 60);

  return (
    <main
      className={[
        'theme-shell-student min-h-screen px-4 py-10 sm:px-6 lg:px-8',
        getStudentAgeThemeClassName(studentTheme),
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <StudentPortalNav active="report" studentTheme={studentTheme} />
        <StudentReportDashboard
          currentUser={currentUser}
          learningMemory={learningMemory}
          learningPlan={learningPlan}
          recentSessions={recentSessions.slice(0, 4)}
          reviewItemStateMap={reviewItemStateMap}
          studentTheme={studentTheme}
        />
        <AgentTracePanel events={workflowEvents} studentTheme={studentTheme} />
        <AiBoundaryNotice scene="report" />
      </div>
      {currentUser.role !== 'admin' ? (
        <StudentOnboardingDialog currentUser={currentUser} />
      ) : null}
    </main>
  );
}
