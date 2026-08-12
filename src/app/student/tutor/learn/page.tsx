import ChatContainer from '@/components/ChatContainer';
import StudentOnboardingDialog from '@/components/student/StudentOnboardingDialog';
import { requireCurrentUser } from '@/lib/authSession';
import { buildLearningStageKickoffPrompt } from '@/lib/learningStageKickoffPrompt';
import { getCurrentLearningPlanStage } from '@/lib/learningPlan';
import {
  listUserChatSessionListItems,
  readUserChatSession,
} from '@/lib/serverChatSessionStore';
import { readLatestLearningPlan } from '@/lib/serverLearningPlanStore';
import {
  getStudentAgeThemeClassName,
} from '@/lib/studentAgeTheme';
import {
  findStudentTutorRestoredSession,
  type StudentTutorLaunchAction,
} from '@/lib/studentTutor';
import { formatStudentTutorKickoffLabel } from '@/lib/studentTutorWorkspace';

type StudentTutorLearnSearchParams = {
  launch?: string | string[];
  session?: string | string[];
  topic?: string | string[];
};

function getFirstSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getStudentTutorLearnNextPath(searchParams: StudentTutorLearnSearchParams) {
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
  return query ? `/student/tutor/learn?${query}` : '/student/tutor/learn';
}

export default async function StudentTutorLearnPage({
  searchParams,
}: {
  searchParams: Promise<StudentTutorLearnSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const currentUser = await requireCurrentUser(
    getStudentTutorLearnNextPath(resolvedSearchParams),
  );
  const studentTheme = 'senior' as const;
  const [initialSessionSummaries, learningPlan] = await Promise.all([
    listUserChatSessionListItems(currentUser.id),
    readLatestLearningPlan(currentUser.id),
  ]);
  const requestedSessionId = Array.isArray(resolvedSearchParams.session)
    ? resolvedSearchParams.session[0]
    : resolvedSearchParams.session;
  const launchAction = Array.isArray(resolvedSearchParams.launch)
    ? resolvedSearchParams.launch[0]
    : resolvedSearchParams.launch;
  const launchTopic = Array.isArray(resolvedSearchParams.topic)
    ? resolvedSearchParams.topic[0]
    : resolvedSearchParams.topic;
  const normalizedTopic =
    typeof launchTopic === 'string' && launchTopic.trim() ? launchTopic.trim() : null;
  const normalizedLaunchAction: StudentTutorLaunchAction | null =
    launchAction === 'current-stage' ||
    launchAction === 'diagnose' ||
    launchAction === 'review-goal' ||
    launchAction === 'weak-point'
      ? launchAction
      : null;
  const currentStage = getCurrentLearningPlanStage(learningPlan);
  const restoredSessionSummary = findStudentTutorRestoredSession(
    initialSessionSummaries,
    {
      currentStage,
      launchAction: normalizedLaunchAction,
      requestedSessionId:
        typeof requestedSessionId === 'string' ? requestedSessionId : null,
      topic: normalizedTopic,
    },
  );
  const selectedSessionSummary =
    restoredSessionSummary ?? initialSessionSummaries[0] ?? null;
  const orderedSessionSummaries = selectedSessionSummary
    ? [
        selectedSessionSummary,
        ...initialSessionSummaries.filter(
          (session) => session.id !== selectedSessionSummary.id,
        ),
      ]
    : initialSessionSummaries;
  const initialSession = selectedSessionSummary
    ? await readUserChatSession(currentUser.id, selectedSessionSummary.id)
    : null;
  const initialLaunchRequest =
    restoredSessionSummary
      ? null
      : normalizedLaunchAction === 'current-stage' &&
          learningPlan?.status === 'active' &&
          currentStage
        ? {
            id: `current-stage-${learningPlan.id}-${currentStage.id}`,
            input: {
              displayContent:
                currentStage.status === 'in_progress'
                  ? formatStudentTutorKickoffLabel(
                      '继续',
                      studentTheme,
                      currentStage.stageIndex,
                      currentStage.title,
                    )
                  : formatStudentTutorKickoffLabel(
                      '开始',
                      studentTheme,
                      currentStage.stageIndex,
                      currentStage.title,
                    ),
              learningPlanContext: {
                planId: learningPlan.id,
                planTitle: learningPlan.title,
                stageId: currentStage.id,
                stageIndex: currentStage.stageIndex,
                stageTitle: currentStage.title,
              },
              requestContent: buildLearningStageKickoffPrompt(
                learningPlan.title,
                currentStage,
                {
                  isResume: currentStage.status === 'in_progress',
                },
              ),
            },
            startFresh: true,
          }
        : normalizedLaunchAction === 'diagnose'
          ? {
              id: `student-diagnose-${currentUser.id}`,
              input: {
                displayContent: '做一次起点诊断',
                requestContent:
                  '请先根据我当前的学习目标、已有学习画像和现有学习计划状态，给我做一次简短的数学起点诊断。先用 3 个由浅入深的小问题检查我现在最适合从哪里开始，然后根据我的回答继续追问。',
              },
              startFresh: true,
            }
          : normalizedLaunchAction === 'weak-point' && normalizedTopic
            ? {
                id: `student-weak-point-${normalizedTopic}`,
                input: {
                  displayContent: `专项补强：${normalizedTopic}`,
                  requestContent: `请围绕我当前的薄弱点「${normalizedTopic}」直接带我做一轮专项补强。先判断我具体卡在哪一步，再给一个最小例子、一个容易错的反例、一个很小的自检题，并在最后告诉我怎样判断自己是否真的掌握。`,
                },
                startFresh: true,
              }
            : normalizedLaunchAction === 'review-goal' && normalizedTopic
              ? {
                  id: `student-review-goal-${normalizedTopic}`,
                  input: {
                    displayContent: `复盘目标：${normalizedTopic}`,
                    requestContent: `请围绕「${normalizedTopic}」带我做一次复盘。先用直觉解释这个目标真正要求我会什么，再给一个小例子和一个变式检查题，帮助我判断自己是不是稳定掌握了。`,
                  },
                  startFresh: true,
                }
              : null;

  return (
    <main
      className={[
        'h-[100dvh] overflow-hidden theme-shell-student',
        getStudentAgeThemeClassName(studentTheme),
      ].join(' ')}
    >
      <ChatContainer
        currentUser={currentUser}
        experienceVariant="student"
        heightMode="fill"
        initialLaunchRequest={initialLaunchRequest}
        initialSession={initialSession}
        initialSessionSummaries={orderedSessionSummaries}
        preferredActiveSessionId={selectedSessionSummary?.id ?? null}
        studentTheme={studentTheme}
      />
      {currentUser.role !== 'admin' ? (
        <StudentOnboardingDialog currentUser={currentUser} />
      ) : null}
    </main>
  );
}
