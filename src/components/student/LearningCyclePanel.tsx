import Link from 'next/link';
import type { AgentWorkflowEvent } from '@/lib/serverAgentWorkflowStore';
import type { LearningDiagnosis } from '@/lib/learningDiagnosis';
import { getCurrentLearningPlanStage, type LearningPlan } from '@/lib/learningPlan';
import { AGENT_TOOL_CATALOG } from '@/lib/agentWorkflow';
import { buildStudentPracticeHref } from '@/lib/studentPracticeHref';
import { buildStudentTutorHref } from '@/lib/studentTutorHref';

interface LearningCyclePanelProps {
  diagnosis: LearningDiagnosis | null;
  events: AgentWorkflowEvent[];
  plan: LearningPlan | null;
}

interface CycleStep {
  description: string;
  href: string;
  requires?: 'diagnosis' | 'plan';
  title: string;
}

// 每个可用环节都映射到现有工作区，避免流程状态与真实操作入口脱节。
const CYCLE_STEPS: readonly CycleStep[] = [
  { description: '明确能力目标与使用场景', href: '/profile', title: '目标' },
  {
    description: '校准当前基础和建议起点',
    href: buildStudentTutorHref({ launch: 'diagnose' }),
    title: '诊断',
  },
  {
    description: '拆解阶段目标与通过标准',
    href: '/student/tasks',
    requires: 'diagnosis',
    title: '计划',
  },
  {
    description: '围绕当前阶段讲解与追问',
    href: buildStudentTutorHref({ launch: 'current-stage' }),
    requires: 'plan',
    title: '导学',
  },
  {
    description: '用交互模板观察关键关系',
    href: '/studio',
    requires: 'plan',
    title: '实验',
  },
  {
    description: '针对薄弱点完成小任务',
    href: buildStudentPracticeHref({ focus: 'recovery' }),
    requires: 'plan',
    title: '练习',
  },
  {
    description: '依据量规判断通过或复习',
    href: buildStudentPracticeHref({ focus: 'assessment' }),
    requires: 'plan',
    title: '测评',
  },
  { description: '回看证据并返回下一步', href: '/student/report', title: '报告' },
];

type CycleStepState = 'available' | 'completed' | 'current' | 'locked';

function getActiveStep(diagnosis: LearningDiagnosis | null, plan: LearningPlan | null) {
  if (!diagnosis) return 1;
  if (!plan) return 2;
  const stage = getCurrentLearningPlanStage(plan);
  if (stage?.latestAttempt) return stage.latestAttempt.result === 'pass' ? 7 : 5;
  if (stage?.latestAssessment) return 6;
  if (stage?.status === 'in_progress') return 3;
  return 2;
}

function getStepState(
  index: number,
  activeStep: number,
  diagnosis: LearningDiagnosis | null,
  plan: LearningPlan | null,
): CycleStepState {
  const requirement = CYCLE_STEPS[index].requires;
  const isUnlocked =
    !requirement ||
    (requirement === 'diagnosis' && diagnosis !== null) ||
    (requirement === 'plan' && plan !== null);

  if (!isUnlocked) return 'locked';
  if (index === activeStep) return 'current';
  return index < activeStep ? 'completed' : 'available';
}

const STEP_STATE_COPY: Record<CycleStepState, string> = {
  available: '可前往',
  completed: '已完成',
  current: '当前',
  locked: '待解锁',
};

function getStepClassName(state: CycleStepState) {
  const base =
    'group flex min-h-[112px] flex-col justify-between rounded-lg border p-3 text-left transition-colors duration-200';
  if (state === 'current') {
    return `${base} border-[color:var(--claude-accent)] bg-[var(--claude-accent-soft)]`;
  }
  if (state === 'locked') {
    return `${base} cursor-not-allowed border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] text-[var(--claude-text-500)]`;
  }
  return `${base} border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] hover:border-[color:var(--claude-border-strong)] hover:bg-[var(--claude-bg-200)]`;
}

export default function LearningCyclePanel({ diagnosis, events, plan }: LearningCyclePanelProps) {
  const activeStep = getActiveStep(diagnosis, plan);
  const recentEvents = events.slice(0, 5);
  const primaryGap = diagnosis?.result.gaps[0] ?? null;
  const diagnosisActionHref = plan
    ? buildStudentTutorHref({
        launch: primaryGap ? 'weak-point' : 'current-stage',
        topic: primaryGap,
      })
    : buildStudentTutorHref({ launch: 'diagnose' });

  return (
    <section className="claude-card rounded-lg p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase text-[var(--claude-accent)]">Learning cycle</p>
          <h2 className="mt-2 text-xl font-semibold text-[var(--claude-text-100)]">学习闭环</h2>
          <p className="mt-1 text-sm text-[var(--claude-text-500)]">
            当前环节：{CYCLE_STEPS[activeStep].title}
          </p>
        </div>
        {diagnosis ? (
          <span className="claude-accent-pill w-fit rounded-full px-3 py-1 text-xs font-semibold">基线准备度 {diagnosis.result.readinessScore}</span>
        ) : null}
      </div>

      <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
        {CYCLE_STEPS.map((step, index) => {
          const state = getStepState(index, activeStep, diagnosis, plan);
          const content = (
            <>
              <span className="flex items-center justify-between gap-2 text-xs text-[var(--claude-text-500)]">
                <span>{String(index + 1).padStart(2, '0')}</span>
                <span>{STEP_STATE_COPY[state]}</span>
              </span>
              <span>
                <span className="flex items-center justify-between gap-2 text-sm font-semibold text-[var(--claude-text-100)]">
                  {step.title}
                  {state === 'locked' ? null : <span aria-hidden="true">→</span>}
                </span>
                <span className="mt-1 block text-xs leading-5 text-[var(--claude-text-500)]">
                  {state === 'locked'
                    ? step.requires === 'diagnosis'
                      ? '先完成起点诊断'
                      : '先制定学习计划'
                    : step.description}
                </span>
              </span>
            </>
          );

          return (
            <li key={step.title}>
              {state === 'locked' ? (
                <div aria-disabled="true" className={getStepClassName(state)}>
                  {content}
                </div>
              ) : (
                <Link
                  aria-current={state === 'current' ? 'step' : undefined}
                  className={getStepClassName(state)}
                  href={step.href}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>

      {diagnosis ? (
        <div className="mt-6 grid gap-4 border-t border-[color:var(--claude-border)] pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <p className="text-sm font-semibold text-[var(--claude-text-100)]">诊断建议起点</p>
            <p className="mt-2 max-w-[72ch] text-sm leading-6 text-[var(--claude-text-500)]">{diagnosis.result.recommendedStart}</p>
            {diagnosis.result.gaps.length ? <p className="mt-2 text-xs leading-5 text-[var(--claude-text-500)]">优先补强：{diagnosis.result.gaps.join('；')}</p> : null}
          </div>
          <Link
            className="claude-button-secondary inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold"
            href={diagnosisActionHref}
          >
            {plan ? '按建议继续导学' : '继续完善诊断'}
          </Link>
        </div>
      ) : null}

      <div className="mt-6 border-t border-[color:var(--claude-border)] pt-5">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">最近的 Agent 工具执行</p>
        <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">这里只展示工具、状态和耗时，不展示模型隐藏推理或敏感输入。</p>
        {recentEvents.length ? (
          <ul className="mt-3 divide-y divide-[color:var(--claude-border)]">
            {recentEvents.map((event) => (
              <li className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm" key={event.id}>
                <span className="text-[var(--claude-text-300)]">{AGENT_TOOL_CATALOG[event.toolName]}</span>
                <span className={event.status === 'failed' ? 'text-[var(--claude-danger)]' : 'text-[var(--claude-text-500)]'}>
                  {event.status === 'running' ? '处理中' : event.status === 'failed' ? '失败，可重试' : `完成${event.durationMs === null ? '' : ` · ${event.durationMs}ms`}`}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-[var(--claude-text-500)]">完成基线诊断后，这里会显示可追踪的执行记录。</p>}
      </div>
    </section>
  );
}
