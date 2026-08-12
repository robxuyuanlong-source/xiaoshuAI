import { redirect } from 'next/navigation';
import StudentOnboardingDialog from '@/components/student/StudentOnboardingDialog';
import StudentPortalNav from '@/components/student/StudentPortalNav';
import StudentTutorOverview from '@/components/student/StudentTutorOverview';
import StudentTutorSessionRail from '@/components/student/StudentTutorSessionRail';
import { requireCurrentUser } from '@/lib/authSession';
import { getCurrentLearningPlanStage } from '@/lib/learningPlan';
import { listUserChatSessionListItems } from '@/lib/serverChatSessionStore';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import {
  getStudentAgeThemeClassName,
} from '@/lib/studentAgeTheme';
import {
  getStudentTutorRecommendedActions,
  getStudentTutorStageBadge,
  getStudentTutorWeakPoints,
} from '@/lib/studentTutor';
import {
  buildStudentTutorActionCards,
  buildStudentTutorRelatedSessionCards,
} from '@/lib/studentTutorCards';

type StudentTutorSearchParams = {
  launch?: string | string[];
  session?: string | string[];
  topic?: string | string[];
};

function getFirstSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getLegacyLearningHref(searchParams: StudentTutorSearchParams) {
  const params = new URLSearchParams();
  const launch = getFirstSearchParam(searchParams.launch);
  const session = getFirstSearchParam(searchParams.session);
  const topic = getFirstSearchParam(searchParams.topic);

  if (launch) {
    params.set('launch', launch);
  }

  if (session) {
    params.set('session', session);
  }

  if (topic) {
    params.set('topic', topic);
  }

  const query = params.toString();
  return query ? `/student/tutor/learn?${query}` : null;
}

export default async function StudentTutorPage({
  searchParams,
}: {
  searchParams: Promise<StudentTutorSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const legacyLearningHref = getLegacyLearningHref(resolvedSearchParams);

  if (legacyLearningHref) {
    redirect(legacyLearningHref);
  }

  const currentUser = await requireCurrentUser('/student/tutor');
  const studentTheme = 'senior' as const;
  const [initialSessionSummaries, learningPlan] = await Promise.all([
    listUserChatSessionListItems(currentUser.id),
    readLatestLearningPlan(currentUser.id),
  ]);
  const currentStage = getCurrentLearningPlanStage(learningPlan);
  const stageBadge = getStudentTutorStageBadge(learningPlan, currentStage);
  const weakPoints = getStudentTutorWeakPoints(currentStage);
  const recommendedActions = getStudentTutorRecommendedActions(currentStage);
  const actionCards = buildStudentTutorActionCards(currentStage, initialSessionSummaries);
  const relatedSessions = buildStudentTutorRelatedSessionCards(initialSessionSummaries, {
    currentStage,
    launchAction: currentStage ? 'current-stage' : 'diagnose',
    topic: null,
  });

  return (
    <main
      className={[
        'theme-shell-student min-h-[100dvh] overflow-x-hidden px-4 py-4 sm:px-6 lg:px-8',
        getStudentAgeThemeClassName(studentTheme),
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <StudentPortalNav active="tasks" studentTheme={studentTheme} />
        <StudentTutorOverview
          actionCards={actionCards}
          currentStage={currentStage}
          learningPlan={learningPlan}
          recommendedActions={recommendedActions}
          restoredSessionSummary={null}
          stageBadge={stageBadge}
          studentTheme={studentTheme}
          weakPoints={weakPoints}
        />
        <StudentTutorSessionRail sessions={relatedSessions} studentTheme={studentTheme} />
      </div>
      {currentUser.role !== 'admin' ? (
        <StudentOnboardingDialog currentUser={currentUser} />
      ) : null}
    </main>
  );
}
