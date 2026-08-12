/**
 * 长任务等待文案与进度估算。
 *
 * 计划生成、测评出题、测评评分都要调一次大模型，正常也要 20 到 30 秒。
 * 原先这些等待只有一句「正在拆成阶段...」，路演时看起来和卡死没有区别：
 * 学习者不知道系统在做什么、还要多久、卡住了能做什么。
 *
 * 这里把等待期的表达写成纯函数，好处是三个界面共用同一套口径，且可测试：
 *
 * - 提示按已等待时长分级，说明系统当前在做哪一步，而不是重复一句「请稍候」。
 * - 进度条只在总时长可估的任务上显示；流式回答的等待没有上限，画进度条等于编数字。
 * - 进度永远到不了 100%，超时后改口说「可以中断或重试」，并交代中断的后果。
 */

export type LongTaskKind =
  | 'assessment_generate'
  | 'assessment_grade'
  | 'chat_stream'
  | 'plan_generate'
  | 'plan_write'
  | 'progress_refresh';

export interface LongTaskStageHint {
  /** 已等待时长到达这个毫秒数后启用本条提示。第一条的 atMs 也是提示开始出现的时刻。 */
  atMs: number;
  hint: string;
}

export interface LongTaskBudget {
  /** 正常完成时间。进度条在这一刻走到 PERCENT_AT_EXPECTED。 */
  expectedMs: number;
  label: string;
  /** 总时长可估时才显示进度条。 */
  showsPercent: boolean;
  /** 超过这个时间视为异常，提示改成可中断或可重试。 */
  stalledAfterMs: number;
  /** 按 atMs 升序；最后一条对应超时状态。 */
  stages: LongTaskStageHint[];
}

export interface LongTaskProgress {
  elapsedLabel: string;
  /** 还没到第一条提示的时间点时为 null，避免为几百毫秒的操作弹说明。 */
  hint: string | null;
  isStalled: boolean;
  label: string;
  /** 不显示进度条的任务返回 null。 */
  percent: number | null;
}

/** 进度条的上限。留出 3% 是为了不出现「停在 100% 还没结束」。 */
const PERCENT_CEILING = 97;

/** 到达 expectedMs 时的进度。之后按双曲线继续爬，越慢越接近上限。 */
const PERCENT_AT_EXPECTED = 85;

export const LONG_TASK_BUDGETS: Record<LongTaskKind, LongTaskBudget> = {
  assessment_generate: {
    expectedMs: 20_000,
    label: '正在生成正式测评',
    showsPercent: true,
    stalledAfterMs: 50_000,
    stages: [
      { atMs: 0, hint: '正在按本阶段目标出题。' },
      { atMs: 6_000, hint: '正在给每道题设定评分要点，保证结果能对应到具体薄弱点。' },
      { atMs: 14_000, hint: '正在校对题面和作答格式。' },
      { atMs: 20_000, hint: '仍在出题。题目要覆盖概念、应用和迁移三类，通常不超过 40 秒。' },
      {
        atMs: 50_000,
        hint: '已经等了较久。可以关闭后重试，重试会重新出一份题，不影响你已有的作答记录。',
      },
    ],
  },
  assessment_grade: {
    expectedMs: 25_000,
    label: '正在评分并定位薄弱点',
    showsPercent: true,
    stalledAfterMs: 60_000,
    stages: [
      { atMs: 0, hint: '正在逐题比对你的作答与评分要点。' },
      { atMs: 8_000, hint: '正在归纳薄弱点，它们随后会写进学习记忆和补强练习。' },
      { atMs: 16_000, hint: '正在生成下一步建议。' },
      { atMs: 25_000, hint: '仍在评分。这一步决定阶段是否通过，建议不要关闭窗口。' },
      {
        atMs: 60_000,
        hint: '已经等了一分钟。作答已经提交，关闭窗口不会取消评分，稍后回到本阶段可以看到结果。',
      },
    ],
  },
  chat_stream: {
    // 等待期没有上限，进度条会撒谎，所以只报「已经多久没有新内容」。
    expectedMs: 8_000,
    label: '正在等待回答',
    showsPercent: false,
    stalledAfterMs: 25_000,
    stages: [
      { atMs: 5_000, hint: '模型还在组织第一段内容。长回答通常 5 到 15 秒开始输出。' },
      { atMs: 15_000, hint: '输出停了一会儿。可以继续等，也可以停止这次等待再重新发送。' },
      { atMs: 25_000, hint: '已经 25 秒没有新内容。建议停止等待后重发，或把问题拆小一点。' },
    ],
  },
  plan_generate: {
    expectedMs: 25_000,
    label: '正在把目标拆成阶段计划',
    showsPercent: true,
    stalledAfterMs: 60_000,
    stages: [
      { atMs: 0, hint: '正在读取你的目标、基线和可投入时间。' },
      { atMs: 6_000, hint: '正在检索前置知识，确认这条路径该从哪一步开始。' },
      { atMs: 14_000, hint: '正在写每个阶段的通过标准，这一步最花时间。' },
      { atMs: 25_000, hint: '仍在生成。目标越复杂拆得越久，通常不超过一分钟。' },
      {
        atMs: 60_000,
        hint: '已经等了一分钟。可以继续等，也可以关闭窗口稍后重试，同一份输入不会留下重复计划。',
      },
    ],
  },
  plan_write: {
    // 只写库，正常几百毫秒。慢到需要解释时，多半是网络而不是模型。
    expectedMs: 2_000,
    label: '正在保存',
    showsPercent: false,
    stalledAfterMs: 15_000,
    stages: [
      { atMs: 4_000, hint: '保存比平时慢，可能是网络在重连。' },
      { atMs: 15_000, hint: '一直没有写入成功。请检查网络后重试，重复提交不会产生两份数据。' },
    ],
  },
  progress_refresh: {
    expectedMs: 15_000,
    label: '正在刷新阶段进度',
    showsPercent: true,
    stalledAfterMs: 40_000,
    stages: [
      { atMs: 0, hint: '正在回看本阶段的对话，判断你掌握到哪一步。' },
      { atMs: 6_000, hint: '正在整理当前卡点和建议动作。' },
      { atMs: 15_000, hint: '仍在分析。对话越长这一步越慢。' },
      {
        atMs: 40_000,
        hint: '已经等了较久。可以先继续学习，稍后再刷新，进度判断不影响你的学习记录。',
      },
    ],
  },
};

export function getLongTaskBudget(task: LongTaskKind) {
  return LONG_TASK_BUDGETS[task];
}

function normalizeElapsed(elapsedMs: number) {
  return Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
}

/**
 * 双曲线爬升：到 expectedMs 走完 PERCENT_AT_EXPECTED，之后无限接近 PERCENT_CEILING。
 * 单调递增且永远小于 100，所以慢一倍也不会出现「进度条满了但还在转」。
 */
function describePercent(elapsedMs: number, expectedMs: number) {
  const halfLife = (expectedMs * (PERCENT_CEILING - PERCENT_AT_EXPECTED)) / PERCENT_AT_EXPECTED;
  return Math.round((PERCENT_CEILING * elapsedMs) / (elapsedMs + halfLife));
}

function describeElapsed(elapsedMs: number) {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  if (totalSeconds < 60) {
    return `已等待 ${totalSeconds} 秒`;
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds > 0 ? `已等待 ${minutes} 分 ${seconds} 秒` : `已等待 ${minutes} 分`;
}

/** 按已等待时长给出当前该说的话。同一输入永远得到同一结论，便于测试与截图核对。 */
export function describeLongTaskProgress(input: {
  elapsedMs: number;
  task: LongTaskKind;
}): LongTaskProgress {
  const budget = LONG_TASK_BUDGETS[input.task];
  const elapsedMs = normalizeElapsed(input.elapsedMs);
  const stage = budget.stages.reduce<LongTaskStageHint | null>(
    (matched, candidate) => (elapsedMs >= candidate.atMs ? candidate : matched),
    null,
  );

  return {
    elapsedLabel: describeElapsed(elapsedMs),
    hint: stage?.hint ?? null,
    isStalled: elapsedMs >= budget.stalledAfterMs,
    label: budget.label,
    percent: budget.showsPercent ? describePercent(elapsedMs, budget.expectedMs) : null,
  };
}
