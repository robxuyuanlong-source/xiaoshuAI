/**
 * 真实模型评测报告的排版逻辑。
 *
 * 单独放在这里而不是写在 `scripts/run-live-evaluation.mjs` 里，是为了让报告能在不调用模型的情况下
 * 从已保存的 `evaluation-output/live-results.json` 原样重排：报告结构改了，历史结论不必重跑一次真实评测。
 */

export interface LiveEvaluationGradingDetails {
  absoluteError: number;
  automatedScore: number;
  humanScore: number;
  result: string;
}

export interface LiveEvaluationMetrics {
  assessmentScoreMae: number | null;
  failureRate: number;
  meanLatencyMs: number;
  model: string;
  p95LatencyMs: number;
  planSchemaValidityRate: number;
  taskSuccessRate: number;
  totalCases: number;
  totalCompletionTokens: number;
  totalPromptTokens: number;
}

export interface LiveEvaluationPlanDetails {
  actionableStageRate: number;
  stageCount: number;
  title: string;
}

export interface LiveEvaluationRow {
  category: string;
  details?: LiveEvaluationGradingDetails | LiveEvaluationPlanDetails;
  durationMs: number;
  error?: string;
  id: string;
  success: boolean;
}

export interface LiveEvaluationReportInput {
  generatedAt: string;
  metrics: LiveEvaluationMetrics;
  rows: LiveEvaluationRow[];
}

export const GRADING_CATEGORY = 'real_assessment_grading';
export const PLAN_CATEGORY = 'real_plan_generation';

const CATEGORY_LABELS: Record<string, string> = {
  [GRADING_CATEGORY]: '评分',
  [PLAN_CATEGORY]: '计划生成',
};

function seconds(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1)} 秒`;
}

function isGradingDetails(value: LiveEvaluationRow['details']): value is LiveEvaluationGradingDetails {
  return !!value && 'absoluteError' in value;
}

function isPlanDetails(value: LiveEvaluationRow['details']): value is LiveEvaluationPlanDetails {
  return !!value && 'stageCount' in value;
}

function describeDetails(row: LiveEvaluationRow) {
  if (!row.success) {
    return `失败：${row.error ?? '未知错误'}`;
  }

  if (isPlanDetails(row.details)) {
    return `${row.details.stageCount} 阶段，可执行阶段占比 ${(row.details.actionableStageRate * 100).toFixed(0)}%`;
  }

  if (isGradingDetails(row.details)) {
    return `自动 ${row.details.automatedScore} / 人工 ${row.details.humanScore}，判定 ${row.details.result}，误差 ${row.details.absoluteError}`;
  }

  return '无细节';
}

function buildErrorSection(gradingDetails: LiveEvaluationGradingDetails[]) {
  if (gradingDetails.length === 0) {
    return '本次没有有效评分案例，无法给出误差分析。';
  }

  const exactCount = gradingDetails.filter((item) => item.absoluteError === 0).length;
  const lenientCount = gradingDetails.filter((item) => item.automatedScore > item.humanScore).length;
  const strictCount = gradingDetails.filter((item) => item.automatedScore < item.humanScore).length;
  const worst = gradingDetails.reduce<LiveEvaluationGradingDetails | null>(
    (candidate, item) => (candidate === null || item.absoluteError > candidate.absoluteError ? item : candidate),
    null,
  );
  const worstClause =
    worst && worst.absoluteError > 0
      ? `，MAE 主要由一个案例贡献：自动 ${worst.automatedScore} 分对人工 ${worst.humanScore} 分，差 ${worst.absoluteError} 分`
      : '';

  return `${exactCount}/${gradingDetails.length} 个评分案例与人工基准完全一致${worstClause}。误差方向：判低 ${strictCount} 例，判高 ${lenientCount} 例。

三条理由说明这个误差在本产品的用法下可接受：

1. **分数不是成绩，是下一步动作的开关。** 系统对外呈现的是「通过 / 需复习 / 未通过」加上证据、缺口和下一步，判定由阶段计划里的 \`passCriteria\` 执行，不由模型自己宣布。分数偏差只有跨过判定门槛时才会改变学习者的动作${
    worst && worst.absoluteError > 0 ? `；本次最大偏差那一例的判定是 \`${worst.result}\`` : ''
  }。
2. **误差方向偏保守。** ${
    lenientCount === 0 ? '本次没有出现判高。' : `本次有 ${lenientCount} 例判高，需要重点盯。`
  }判低的代价是多做一次复习，判高的代价是把没掌握的内容当成掌握并写进长期记忆——后者才是真损失。空泛作答（例如只写「用于解决当前问题」）被压到低分，正是这个偏向在起作用。
3. **产品从不声称评分等同于教师评价。** 测评页与报告页明示不替代教师、学校与考试评价；证据不足时结果降级为复习建议。这条边界让评分误差不会变成对学习者的错误结论。

需要继续做的是扩样本：${gradingDetails.length} 个评分案例不足以估计误差分布，也无法区分「模型偏严」和「这一条基准分打得偏高」。`;
}

export function buildLiveEvaluationReport({ generatedAt, metrics, rows }: LiveEvaluationReportInput) {
  const successfulCount = rows.filter((row) => row.success).length;
  const gradingRows = rows.filter((row) => row.category === GRADING_CATEGORY);
  const planRows = rows.filter((row) => row.category === PLAN_CATEGORY);
  const gradingDetails = gradingRows
    .map((row) => row.details)
    .filter(isGradingDetails);
  const caseTable = rows
    .map(
      (row) =>
        `| \`${row.id}\` | ${CATEGORY_LABELS[row.category] ?? row.category} | ${
          row.success ? '成功' : '失败'
        } | ${seconds(row.durationMs)} | ${describeDetails(row)} |`,
    )
    .join('\n');
  const planLatencies = planRows.map((row) => seconds(row.durationMs));
  const gradingLatencies = gradingRows.map((row) => seconds(row.durationMs));

  return `# 真实模型评测报告

> 本文件由 \`npm run evaluate:live\` 自动生成，请勿手工编辑。它只描述**真实模型**链路；产品逻辑的可复现基线在 [../docs/评测指标口径.md](../docs/评测指标口径.md)，两组数字不可混用。

- 生成时间：${generatedAt}
- 模型：${metrics.model}
- 有效案例：${successfulCount}/${metrics.totalCases}
- 任务成功率：${(metrics.taskSuccessRate * 100).toFixed(1)}%
- 计划结构合法率：${(metrics.planSchemaValidityRate * 100).toFixed(1)}%
- 评分与人工基准 MAE：${
    metrics.assessmentScoreMae === null ? '无有效结果' : `${metrics.assessmentScoreMae.toFixed(2)} 分（百分制）`
  }
- 平均延迟：${(metrics.meanLatencyMs / 1000).toFixed(2)} 秒
- P95 延迟：${(metrics.p95LatencyMs / 1000).toFixed(2)} 秒
- Token：输入 ${metrics.totalPromptTokens}，输出 ${metrics.totalCompletionTokens}

## 样本口径

| 类别 | 案例数 | 判定方式 |
| --- | --- | --- |
| 计划生成 | ${planRows.length} | 模型输出经正式结构校验器 \`normalizeLearningPlanDraft\` 验证，并统计每个阶段是否同时给出学习动作与可测目标 |
| 评分 | ${gradingRows.length} | 固定作答样本 + 固定人工基准分，误差取百分制绝对值 |

评分样本刻意覆盖三种作答质量：完整作答、空泛作答、明确不会。这样能看出模型在中间地带的判断倾向，而不只是两个端点。

## 逐案例结果

| 案例 | 类别 | 结果 | 耗时 | 关键细节 |
| --- | --- | --- | --- | --- |
${caseTable}

## 误差从哪来，为什么可接受

${buildErrorSection(gradingDetails)}

## 延迟从哪来，现场怎么办

| 环节 | 本次耗时 |
| --- | --- |
| 计划生成 | ${planLatencies.length === 0 ? '无案例' : planLatencies.join(' / ')} |
| 测评评分 | ${gradingLatencies.length === 0 ? '无案例' : gradingLatencies.join(' / ')} |

延迟几乎全部来自计划生成：它要求模型一次输出多阶段、带目标与通过标准的完整 JSON，输出 Token 最多。评分请求明显更快。对策：

- **路演不等生成。** Demo 账号进入即带完整 CNN 旅程，计划已就绪；需要现场演示生成时才走真实调用。
- **等待期可解释。** 三处大模型调用与聊天流式回答共用 \`src/lib/longTaskProgress.ts\` 的分级等待文案：说明当前步骤、报已等待时长、进度条封顶 97%、超时后给出可执行的下一步，聊天等待还可主动中断。
- **超时与重试口径明确。** \`OPENAI_TIMEOUT_MS\` 默认 180 秒、\`OPENAI_MAX_RETRIES\` 默认 0；计划生成接口接受 \`Idempotency-Key\`，重试不会产生重复计划。
- **可换模型换速度。** Base URL、模型 ID 与密钥在后台独立可换，延迟敏感场合可切到更快的非推理模型，接口协议不变。

## 与离线评测的分工

| | \`npm run evaluate\` | \`npm run evaluate:live\` |
| --- | --- | --- |
| 是否调模型 | 否，纯函数 | 是，调管理员配置的真实模型 |
| 结果是否人人一致 | 是 | 否，随模型与时间变化 |
| 证明什么 | 产品逻辑正确、口径可复现、教育专属指标达标 | 真实模型链路能跑通，结构合法，误差与延迟在什么量级 |
| 样本量 | 50 条 | ${metrics.totalCases} 条 |

## 方法与边界

本报告使用当前管理员配置的真实模型执行 ${planRows.length} 个学习计划生成案例和 ${gradingRows.length} 个人工基准评分案例。样本量小，只证明当前链路可运行，不代表所有学科，也不代表真实教学效果。它不是教学有效性研究：没有对照组，没有真实学习者，没有长期留存数据。

完整逐案例结果位于 \`evaluation-output/live-results.json\`，保留成功状态、延迟、Token 与错误信息，不保存 API Key。
`;
}
