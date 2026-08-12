'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import LearningPlanComposerDialog from '@/components/LearningPlanComposerDialog';
import type { AppUser } from '@/lib/authTypes';
import type { ChatSessionListItem } from '@/lib/chatSessions';
import type { LearningPlan, LearningPlanDraft } from '@/lib/learningPlan';
import type { LearningMemory } from '@/lib/learningMemory';
import { formatDiagnosisForPrompt, type LearningDiagnosis } from '@/lib/learningDiagnosis';
import type { StudentAgeTheme } from '@/lib/studentAgeTheme';
import type { StudentReviewItemStateMap } from '@/lib/studentPortal';
import type { AgentWorkflowEvent } from '@/lib/serverAgentWorkflowStore';
import { useLearningPlan } from '@/lib/useLearningPlan';
import StudentHomeDashboard from './StudentHomeDashboard';

interface StudentHomeExperienceProps {
  currentUser: AppUser;
  learningMemory: LearningMemory;
  learningDiagnosis: LearningDiagnosis | null;
  learningPlan: LearningPlan | null;
  recentSessions: ChatSessionListItem[];
  reviewItemStateMap: StudentReviewItemStateMap;
  studentTheme: StudentAgeTheme;
  workflowEvents: AgentWorkflowEvent[];
}

export default function StudentHomeExperience({
  currentUser,
  learningMemory,
  learningDiagnosis,
  learningPlan,
  recentSessions,
  reviewItemStateMap,
  studentTheme,
  workflowEvents,
}: StudentHomeExperienceProps) {
  const router = useRouter();
  const [isPlanComposerOpen, setIsPlanComposerOpen] = useState(false);
  const [initialKnowledgePointId, setInitialKnowledgePointId] = useState<string | null>(null);
  const [planFeedback, setPlanFeedback] = useState('');
  const {
    currentPlan,
    generatePlan,
    isPlanBusy,
    planBusyStartedAt,
    planBusyTask,
    savePlan,
  } = useLearningPlan();
  const effectivePlan = currentPlan ?? learningPlan;

  function handleCreatePlan(knowledgePointId?: string) {
    setInitialKnowledgePointId(knowledgePointId ?? null);
    setIsPlanComposerOpen(true);
  }

  async function handlePlanSave(draft: LearningPlanDraft) {
    try {
      setPlanFeedback('');
      await savePlan(draft);
      setIsPlanComposerOpen(false);
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : '学习计划保存失败。';
      setPlanFeedback(message);
      throw error;
    }
  }

  return (
    <>
      <StudentHomeDashboard
        currentUser={currentUser}
        isPlanBusy={isPlanBusy}
        learningMemory={learningMemory}
        learningDiagnosis={learningDiagnosis}
        learningPlan={effectivePlan}
        onCreatePlan={handleCreatePlan}
        planFeedback={planFeedback}
        recentSessions={recentSessions}
        reviewItemStateMap={reviewItemStateMap}
        studentTheme={studentTheme}
        workflowEvents={workflowEvents}
      />
      {isPlanComposerOpen ? (
        <LearningPlanComposerDialog
          busyStartedAt={planBusyStartedAt}
          busyTask={planBusyTask}
          canCreateCustomPlan
          initialDiagnosticSummary={formatDiagnosisForPrompt(learningDiagnosis)}
          initialGradeLevel={currentUser.gradeLevel}
          initialGoal={currentUser.goalContext}
          initialKnowledgePointId={initialKnowledgePointId}
          initialMathStage={currentUser.mathStage}
          isBusy={isPlanBusy}
          isOpen
          onClose={() => setIsPlanComposerOpen(false)}
          onGenerate={generatePlan}
          onSave={handlePlanSave}
        />
      ) : null}
    </>
  );
}
