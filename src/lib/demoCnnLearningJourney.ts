import { updateUser } from './authStore.ts';
import { getDatabase } from './database.ts';
import { buildDemoAgentWorkflowEventRows } from './demoAgentWorkflowSeed.ts';
import { buildCnnOverfittingDemoResponse } from './demoCnnChatSeed.ts';
import { createLearningDiagnosis } from './serverLearningDiagnosisStore.ts';
import {
  advanceLearningPlanStage,
  createLearningPlan,
  createStageAssessment,
  saveStageProgressNote,
  startLearningPlanStage,
  submitStageAssessmentAttempt,
} from './serverLearningPlanStore.ts';
import {
  buildStudentExerciseModes,
  buildStudentRecoveryModes,
  type StudentExerciseMode,
} from './studentPractice.ts';
import { createStudentReviewItemKey } from './studentReview.ts';
import { createStudentExerciseWorkspaceState } from './studentPracticeWorkspace.ts';
import type { LearningPlan, LearningPlanDraft, LearningPlanEvaluation, LearningPlanStage } from './learningPlan.ts';
import { normalizeLearningMemory, type LearningMemory } from './learningMemory.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

const CNN_PLAN_DRAFT: LearningPlanDraft = {
  goal: '6 周内使用 PyTorch 独立完成一个 CIFAR-10 卷积神经网络项目，能够解释网络结构、诊断过拟合，并完成迁移学习与模型评估。',
  sourceMaterialSummary:
    '学习材料覆盖 Python/PyTorch 张量基础、CNN 核心机制、训练调参与实验记录、迁移学习、Grad-CAM 可解释性和轻量部署。案例数据集使用 CIFAR-10。',
  stages: [
    {
      description: '从图像张量出发，建立卷积核、步幅、填充、通道和感受野的可计算直觉。',
      estimatedMinutes: 180,
      objectives: [
        { id: 'cnn-tensor-shape', required: true, title: '解释 NCHW 图像张量与通道含义', type: 'concept' },
        { id: 'cnn-output-shape', required: true, title: '计算卷积层输出尺寸', type: 'application' },
        { id: 'cnn-receptive-field', required: true, title: '用局部特征解释卷积与感受野', type: 'concept' },
      ],
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.75,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      prerequisites: ['Python 基础语法', '矩阵与张量的形状', '基本线性代数'],
      studyActions: ['手算 3 组卷积输出尺寸', '用小矩阵演示一次二维卷积', '在 PyTorch 中打印每层张量形状'],
      title: '图像张量与卷积直觉',
    },
    {
      description: '把卷积、激活、池化和全连接层组合成可运行网络，并能核对参数量与前向传播形状。',
      estimatedMinutes: 240,
      objectives: [
        { id: 'cnn-architecture', required: true, title: '搭建基础 CNN 网络结构', type: 'application' },
        { id: 'cnn-activation-pooling', required: true, title: '解释 ReLU 与池化的作用边界', type: 'concept' },
        { id: 'cnn-parameter-count', required: true, title: '计算参数量并检查前向形状', type: 'application' },
      ],
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.78,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      prerequisites: ['图像张量与卷积直觉'],
      studyActions: ['实现 Conv-BN-ReLU 模块', '加入池化并记录特征图变化', '完成一次随机输入前向测试'],
      title: '搭建可运行的 CNN',
    },
    {
      description: '完成训练循环，读懂损失与指标曲线，并用可复现的对照实验定位过拟合和训练不稳定。',
      estimatedMinutes: 300,
      objectives: [
        { id: 'cnn-training-loop', required: true, title: '实现可靠的训练与验证循环', type: 'application' },
        { id: 'cnn-overfitting', required: true, title: '根据曲线诊断过拟合并选择干预措施', type: 'transfer' },
        { id: 'cnn-experiment-design', required: true, title: '设计单变量对照实验并记录结论', type: 'transfer' },
      ],
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.8,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      prerequisites: ['搭建可运行的 CNN', '交叉熵损失与梯度下降'],
      studyActions: ['完成 train/eval 模式切换检查', '绘制训练与验证损失曲线', '比较数据增强、权重衰减和 Dropout'],
      title: '训练、评估与过拟合诊断',
    },
    {
      description: '使用预训练模型完成特征提取和微调，比较冻结策略对精度、速度与泛化的影响。',
      estimatedMinutes: 240,
      objectives: [
        { id: 'cnn-transfer-head', required: true, title: '替换分类头并完成特征提取', type: 'application' },
        { id: 'cnn-fine-tuning', required: true, title: '制定分层解冻与学习率策略', type: 'transfer' },
      ],
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.8,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      prerequisites: ['训练、评估与过拟合诊断'],
      studyActions: ['使用 ResNet18 替换分类头', '比较冻结骨干与全量微调', '记录不同学习率下的验证表现'],
      title: '迁移学习与微调',
    },
    {
      description: '用混淆矩阵和 Grad-CAM 分析错误，将模型导出并形成包含限制说明的项目报告。',
      estimatedMinutes: 240,
      objectives: [
        { id: 'cnn-error-analysis', required: true, title: '完成分类错误与混淆矩阵分析', type: 'transfer' },
        { id: 'cnn-interpretability', required: true, title: '使用 Grad-CAM 解释模型关注区域', type: 'application' },
        { id: 'cnn-delivery', required: true, title: '导出模型并撰写可复现实验报告', type: 'transfer' },
      ],
      passCriteria: {
        fatalMisconceptionsAllowed: 0,
        minimumObjectiveScore: 0.82,
        needsTransferQuestion: true,
        requiredObjectivesMustPass: true,
      },
      prerequisites: ['迁移学习与微调'],
      studyActions: ['输出逐类别准确率与混淆矩阵', '生成 6 张 Grad-CAM 案例', '导出 TorchScript 并记录推理限制'],
      title: '解释、部署与项目复盘',
    },
  ],
  title: '卷积神经网络实战：从卷积原理到 CIFAR-10 项目',
};

const MEMORY: Omit<LearningMemory, 'updatedAt'> = {
  currentLevel: '能独立搭建基础 CNN，正在补强训练诊断与实验设计',
  masteredConcepts: ['NCHW 张量形状', '卷积输出尺寸', '感受野直觉', 'Conv-BN-ReLU 模块', '参数量计算'],
  preferredStyles: ['先画张量形状再写代码', '用最小可运行实验验证', '给出排错检查清单'],
  recentGoals: ['完成 CIFAR-10 基线模型', '把验证准确率稳定提升到 78%', '形成可复现实验记录'],
  version: 1,
  weakPoints: ['数据增强与验证集隔离', 'Dropout 在 train/eval 模式下的差异', '学习率调度的选择依据'],
};

type StageSeed = {
  answers: Record<string, string>;
  assessment: {
    answerKey: Record<string, string>;
    questions: Array<{
      id: string;
      objectiveIds: string[];
      prompt: string;
      type: 'concept' | 'application' | 'transfer';
    }>;
    rubric: string[];
  };
  evaluation: LearningPlanEvaluation;
  progress: {
    evidence: string[];
    recommendedNextActions: string[];
    summary: string;
    weakPoints: string[];
  };
};

const STAGE_SEEDS: StageSeed[] = [
  {
    answers: {
      'cnn-s1-q1': '输入 32，卷积核 3，padding 1，stride 1，因此输出仍为 32；输出通道由卷积核组数 16 决定。',
      'cnn-s1-q2': '浅层像素只影响局部区域，叠加卷积层后感受野扩大，可以组合出边缘、纹理和部件特征。',
    },
    assessment: {
      answerKey: {
        'cnn-s1-q1': '使用 floor((W-K+2P)/S)+1 计算空间尺寸，输出通道等于卷积核个数。',
        'cnn-s1-q2': '说明权重共享、局部连接与层叠后感受野扩大的关系。',
      },
      questions: [
        { id: 'cnn-s1-q1', objectiveIds: ['cnn-tensor-shape', 'cnn-output-shape'], prompt: '输入为 N×3×32×32，使用 16 个 3×3、stride=1、padding=1 的卷积核，输出形状是什么？说明计算过程。', type: 'application' },
        { id: 'cnn-s1-q2', objectiveIds: ['cnn-receptive-field'], prompt: '为什么多层 3×3 卷积能够逐步识别更复杂的图像结构？', type: 'concept' },
      ],
      rubric: ['输出形状与公式正确', '能解释输出通道来源', '能把局部连接与感受野联系起来'],
    },
    evaluation: {
      fatalMisconceptions: [],
      nextActions: ['进入网络搭建阶段，并坚持打印每层张量形状。'],
      objectives: [
        { evidence: ['能正确解释批次、通道、高和宽'], gaps: [], objectiveId: 'cnn-tensor-shape', score: 0.92, status: 'pass', title: '解释 NCHW 图像张量与通道含义' },
        { evidence: ['两道输出尺寸题均计算正确'], gaps: [], objectiveId: 'cnn-output-shape', score: 0.9, status: 'pass', title: '计算卷积层输出尺寸' },
        { evidence: ['能说明层叠卷积扩大感受野'], gaps: [], objectiveId: 'cnn-receptive-field', score: 0.84, status: 'pass', title: '用局部特征解释卷积与感受野' },
      ],
      overallScore: 0.89,
      result: 'pass',
      summary: '卷积基础已经稳定，能够从输入参数推导输出形状，并用感受野解释层级特征。',
    },
    progress: {
      evidence: ['完成 6 组输出尺寸手算', '用 5×5 小矩阵验证卷积过程', 'PyTorch 前向形状与手算一致'],
      recommendedNextActions: ['开始实现 Conv-BN-ReLU 模块', '继续保留逐层 shape 日志'],
      summary: '已建立卷积运算和张量形状的稳定直觉，可以进入网络结构搭建。',
      weakPoints: ['复杂 stride 与 padding 组合需要继续自检'],
    },
  },
  {
    answers: {
      'cnn-s2-q1': '两组 Conv-BN-ReLU 后池化，再接自适应平均池化和线性分类头；前向时逐层断言 batch 和 channel。',
      'cnn-s2-q2': '第一层参数为 16×3×3×3，加 16 个 bias；池化没有可训练参数。',
    },
    assessment: {
      answerKey: {
        'cnn-s2-q1': '网络应包含明确的特征提取块、尺寸收缩策略和分类头，并说明形状检查。',
        'cnn-s2-q2': '卷积参数为 out_channels×in_channels×K×K，加可选 bias；池化无可训练参数。',
      },
      questions: [
        { id: 'cnn-s2-q1', objectiveIds: ['cnn-architecture', 'cnn-activation-pooling'], prompt: '为 CIFAR-10 设计一个两阶段 CNN，并说明每个模块的职责与输出形状。', type: 'application' },
        { id: 'cnn-s2-q2', objectiveIds: ['cnn-parameter-count'], prompt: '计算 Conv2d(3,16,3,padding=1) 的参数量，并说明 MaxPool2d 是否增加参数。', type: 'application' },
      ],
      rubric: ['网络结构可运行', '模块职责解释准确', '参数量计算正确并区分可训练参数'],
    },
    evaluation: {
      fatalMisconceptions: [],
      nextActions: ['进入训练阶段，固定随机种子并建立基线实验表。'],
      objectives: [
        { evidence: ['完成可运行的 SimpleCNN'], gaps: [], objectiveId: 'cnn-architecture', score: 0.9, status: 'pass', title: '搭建基础 CNN 网络结构' },
        { evidence: ['能区分激活与池化的职责'], gaps: [], objectiveId: 'cnn-activation-pooling', score: 0.82, status: 'pass', title: '解释 ReLU 与池化的作用边界' },
        { evidence: ['参数量和前向 shape 核对正确'], gaps: [], objectiveId: 'cnn-parameter-count', score: 0.88, status: 'pass', title: '计算参数量并检查前向形状' },
      ],
      overallScore: 0.87,
      result: 'pass',
      summary: '已经能独立搭建并验证基础 CNN，代码结构、参数量和前向形状都有可复查证据。',
    },
    progress: {
      evidence: ['SimpleCNN 前向测试通过', '模型参数量记录为 122570', '随机输入输出形状为 8×10'],
      recommendedNextActions: ['建立训练/验证循环', '记录每轮 loss、accuracy 和学习率'],
      summary: '基础网络已经可运行，下一步重点转向训练可靠性和实验诊断。',
      weakPoints: ['BatchNorm 在小批次下的统计波动'],
    },
  },
  {
    answers: {
      'cnn-s3-q1': '训练准确率 94%，验证准确率 69%，两者差距持续扩大，判断为过拟合；先核对数据划分，再逐项比较增强和权重衰减。',
      'cnn-s3-q2': '我会一次只改一个变量，但还没有把 train/eval 模式和增强顺序列入固定检查项。',
      'cnn-s3-q3': '先固定种子和基线，分别测试增强、weight decay、dropout，记录最佳 epoch 和验证指标。',
    },
    assessment: {
      answerKey: {
        'cnn-s3-q1': '识别明显泛化间隙，并优先排除数据泄漏，再选择增强、正则化或早停。',
        'cnn-s3-q2': '训练阶段启用梯度和 train 模式，验证阶段使用 eval 与 no_grad，且验证集不使用随机训练增强。',
        'cnn-s3-q3': '固定随机种子、数据划分和评价指标，每次仅改变一个变量并记录结论。',
      },
      questions: [
        { id: 'cnn-s3-q1', objectiveIds: ['cnn-overfitting'], prompt: '训练准确率持续上升到 94%，验证准确率停在 69%，你如何判断问题并安排排查顺序？', type: 'transfer' },
        { id: 'cnn-s3-q2', objectiveIds: ['cnn-training-loop'], prompt: '写出可靠训练循环与验证循环必须不同的三个关键点。', type: 'application' },
        { id: 'cnn-s3-q3', objectiveIds: ['cnn-experiment-design'], prompt: '设计一个比较数据增强、权重衰减和 Dropout 的最小对照实验。', type: 'transfer' },
      ],
      rubric: ['先排除数据问题再调参', '明确 train/eval 与梯度开关', '实验一次只改变一个变量并记录指标'],
    },
    evaluation: {
      fatalMisconceptions: [],
      nextActions: ['补齐 train/eval 模式检查清单', '确认验证集未应用随机增强', '完成三组单变量实验后重新测评'],
      objectives: [
        { evidence: ['训练循环主体与指标累计正确'], gaps: ['Dropout 在 train/eval 模式下的差异'], objectiveId: 'cnn-training-loop', score: 0.72, status: 'review', title: '实现可靠的训练与验证循环' },
        { evidence: ['能从泛化间隙识别过拟合'], gaps: ['数据增强与验证集隔离'], objectiveId: 'cnn-overfitting', score: 0.68, status: 'review', title: '根据曲线诊断过拟合并选择干预措施' },
        { evidence: ['提出单变量实验思路'], gaps: ['学习率调度的选择依据'], objectiveId: 'cnn-experiment-design', score: 0.64, status: 'review', title: '设计单变量对照实验并记录结论' },
      ],
      overallScore: 0.68,
      result: 'review',
      summary: '已经能识别过拟合并提出干预方向，但训练/验证边界和实验控制变量还不够稳定，需要补强后再测。',
    },
    progress: {
      evidence: ['完成 20 epoch 基线训练', '保存训练/验证 loss 与 accuracy 曲线', '定位到第 8 个 epoch 后泛化间隙扩大'],
      recommendedNextActions: ['先核对 train/eval 模式和验证增强', '完成增强、weight decay、Dropout 三组单变量实验', '为每次实验记录随机种子与最佳 epoch'],
      summary: '基线模型已跑通，当前验证准确率 69%。主要瓶颈不是网络能否训练，而是过拟合诊断和实验控制不够严谨。',
      weakPoints: ['数据增强与验证集隔离', 'Dropout 在 train/eval 模式下的差异', '学习率调度的选择依据'],
    },
  },
];

/**
 * 清空成人演示账号的学习轨迹，但保留账号、登录会话和系统级模型配置。
 * 该边界保证重建演示内容不会影响管理员或其他真实学习者。
 */
function resetDemoLearningData(userId: string) {
  const db = getDatabase();
  const ownerKey = `user-${userId}`;

  db.exec('BEGIN');
  try {
    for (const table of [
      'operation_idempotency',
      'student_review_item_states',
      'student_practice_progress',
      'learning_diagnostics',
      'chat_sessions',
      'learning_plans',
      'agent_workflow_events',
      'usage_events',
    ]) {
      db.prepare(`DELETE FROM ${table} WHERE user_id = :userId`).run({ userId });
    }
    db.prepare('DELETE FROM learning_memories WHERE owner_key = :ownerKey').run({ ownerKey });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function getStage(plan: LearningPlan, stageIndex: number) {
  const stage = plan.stages.find((item) => item.stageIndex === stageIndex);
  if (!stage) {
    throw new Error(`CNN 演示计划缺少第 ${stageIndex + 1} 阶段。`);
  }
  return stage;
}

function requirePlan(plan: LearningPlan | null, operation: string): LearningPlan {
  if (!plan) {
    throw new Error(`CNN 演示数据在${operation}后读取失败。`);
  }
  return plan;
}

async function seedStageEvidence(
  userId: string,
  plan: LearningPlan,
  stageIndex: number,
  seed: StageSeed,
) {
  const stage = getStage(plan, stageIndex);
  await startLearningPlanStage(userId, plan.id, stage.id);
  await saveStageProgressNote(userId, plan.id, stage.id, seed.progress);
  const assessmentResult = await createStageAssessment(
    userId,
    plan.id,
    stage.id,
    seed.assessment,
  );
  const attemptResult = await submitStageAssessmentAttempt(
    userId,
    plan.id,
    stage.id,
    assessmentResult.assessment.id,
    seed.answers,
    seed.evaluation,
  );

  return requirePlan(attemptResult.plan, `保存第 ${stageIndex + 1} 阶段测评`);
}

async function seedPlanProgress(userId: string) {
  let plan = requirePlan(
    await createLearningPlan(userId, CNN_PLAN_DRAFT, { activate: true }),
    '创建学习计划',
  );

  for (let stageIndex = 0; stageIndex < STAGE_SEEDS.length; stageIndex += 1) {
    plan = await seedStageEvidence(userId, plan, stageIndex, STAGE_SEEDS[stageIndex]);
    if (stageIndex < STAGE_SEEDS.length - 1) {
      plan = requirePlan(
        await advanceLearningPlanStage(
          userId,
          plan.id,
          getStage(plan, stageIndex).id,
        ),
        `推进第 ${stageIndex + 1} 阶段`,
      );
    }
  }

  return plan;
}

function createMessageContext(plan: LearningPlan, stage: LearningPlanStage) {
  return {
    attachmentSummary: null,
    learningPlanContext: {
      planId: plan.id,
      planTitle: plan.title,
      stageId: stage.id,
      stageIndex: stage.stageIndex,
      stageTitle: stage.title,
    },
    warnings: [],
  };
}

function createChatMessages(
  sessionKey: string,
  plan: LearningPlan,
  stage: LearningPlanStage,
  userContent: string,
  assistantContent: string,
) {
  return [
    {
      content: userContent,
      id: `${sessionKey}-user`,
      role: 'user' as const,
      structuredData: createMessageContext(plan, stage),
    },
    {
      content: assistantContent,
      id: `${sessionKey}-assistant`,
      role: 'assistant' as const,
    },
  ];
}

async function seedChatHistory(userId: string, plan: LearningPlan) {
  const now = Date.now();
  const db = getDatabase();
  const insertSession = db.prepare(`
    INSERT INTO chat_sessions (
      id, user_id, custom_title, is_pinned, teaching_mode,
      selected_artifact_id, created_at, updated_at
    ) VALUES (
      :id, :userId, :customTitle, :isPinned, :teachingMode,
      NULL, :createdAt, :updatedAt
    )
  `);
  const insertMessage = db.prepare(`
    INSERT INTO chat_messages (
      id, session_id, role, content, structured_data_json, sort_index, created_at
    ) VALUES (
      :id, :sessionId, :role, :content, :structuredDataJson, :sortIndex, :createdAt
    )
  `);
  const sessions = [
    {
      assistant: '把卷积核看成一个可学习的局部检测器。它在图像上复用同一组权重，因此既减少参数，又能在不同位置识别同类边缘。你已经用 5×5 小矩阵验证了这个过程。',
      dayOffset: 5,
      stage: getStage(plan, 0),
      title: '卷积核为什么能识别局部特征',
      user: '卷积核为什么要共享权重？请结合边缘检测解释。',
    },
    {
      assistant: '按“输入通道 → 输出通道 → 空间尺寸”三步检查。你的网络在第二次池化后得到 64×8×8，再通过自适应平均池化变成 64×1×1，因此分类头输入应为 64。',
      dayOffset: 3,
      stage: getStage(plan, 1),
      title: '逐层检查 CNN 张量形状',
      user: '我的全连接层总是 shape mismatch，帮我逐层核对。',
    },
    {
      assistant: buildCnnOverfittingDemoResponse(),
      dayOffset: 1,
      stage: getStage(plan, 2),
      title: 'CIFAR-10 过拟合排查',
      user: '训练准确率 94%，验证只有 69%，我应该先改网络还是先加正则化？',
    },
    {
      assistant: '这段验证代码还缺少 model.eval()。即使使用 no_grad()，Dropout 仍可能保持训练行为，BatchNorm 也会更新统计量。先补齐 eval 模式，再确认验证集没有随机训练增强。',
      dayOffset: 0,
      stage: getStage(plan, 2),
      title: '验证循环与 Dropout 模式检查',
      user: '我验证时用了 torch.no_grad()，为什么每次准确率还是波动很大？',
    },
  ];

  for (const [index, session] of sessions.entries()) {
    const sessionKey = `cnn-demo-${userId}-${index + 1}`;
    const timestamp = now - session.dayOffset * DAY_MS;
    const messages = createChatMessages(
      sessionKey,
      plan,
      session.stage,
      session.user,
      session.assistant,
    );
    insertSession.run({
      createdAt: timestamp,
      customTitle: session.title,
      id: sessionKey,
      isPinned: index === sessions.length - 1 ? 1 : 0,
      teachingMode: index === sessions.length - 1 ? 'strict-proof' : 'auto',
      updatedAt: timestamp,
      userId,
    });
    messages.forEach((message, sortIndex) => {
      insertMessage.run({
        content: message.content,
        createdAt: timestamp + sortIndex,
        id: message.id,
        role: message.role,
        sessionId: sessionKey,
        sortIndex,
        structuredDataJson: message.structuredData
          ? JSON.stringify(message.structuredData)
          : null,
      });
    });
  }
}

function markPracticeProgress(
  modes: StudentExerciseMode[],
  completedByMode: Record<string, number>,
) {
  const state = createStudentExerciseWorkspaceState(modes);

  for (const mode of modes) {
    const completedCount = completedByMode[mode.id] ?? 0;
    mode.drills.forEach((drill, index) => {
      if (index >= completedCount) return;
      state.modes[mode.id].drills[drill.id] = {
        completed: true,
        notes: '已完成演示练习，并记录了自检依据。',
      };
    });
  }

  return state;
}

async function seedPracticeAndReview(
  userId: string,
  plan: LearningPlan,
  memory: LearningMemory,
) {
  const exerciseModes = buildStudentExerciseModes(plan, memory, {});
  const recoveryModes = buildStudentRecoveryModes(plan, memory, {});

  const db = getDatabase();
  const updatedAt = Date.now();
  const insertProgress = db.prepare(`
    INSERT INTO student_practice_progress (
      user_id, storage_key_suffix, content_json, updated_at
    ) VALUES (
      :userId, :storageKeySuffix, :contentJson, :updatedAt
    )
  `);
  insertProgress.run({
    contentJson: JSON.stringify(
      markPracticeProgress(exerciseModes, { foundation: 2, 'weak-point': 1 }),
    ),
    storageKeySuffix: 'modes',
    updatedAt,
    userId,
  });
  insertProgress.run({
    contentJson: JSON.stringify(
      markPracticeProgress(recoveryModes, {
        'recovery-cnn-training-loop': 1,
      }),
    ),
    storageKeySuffix: 'recovery',
    updatedAt,
    userId,
  });
  db.prepare(`
    INSERT INTO student_review_item_states (
      user_id, item_key, status, updated_at
    ) VALUES (
      :userId, :itemKey, 'completed', :updatedAt
    )
  `).run({
    itemKey: createStudentReviewItemKey('复杂 stride 与 padding 组合需要继续自检'),
    updatedAt,
    userId,
  });
}

/**
 * 补写演示账号的 Agent 工具调用记录。真实运行会由 runAgentTool 落库，
 * 演示数据需要显式补齐，否则轨迹面板对演示账号完全空白。
 * 事件里包含一条失败后重试成功的链路，用来展示失败也可追溯。
 */
function seedAgentWorkflowEvents(userId: string) {
  const db = getDatabase();
  const insertEvent = db.prepare(`
    INSERT INTO agent_workflow_events (
      id, user_id, workflow_id, workflow_type, step, tool_name, status,
      input_summary, result_summary, error_code, duration_ms, created_at
    ) VALUES (
      :id, :userId, :workflowId, :workflowType, :step, :toolName, :status,
      :inputSummary, :resultSummary, :errorCode, :durationMs, :createdAt
    )
  `);
  const rows = buildDemoAgentWorkflowEventRows(userId, Date.now());
  for (const row of rows) {
    insertEvent.run({
      createdAt: row.createdAt,
      durationMs: row.durationMs,
      errorCode: row.errorCode,
      id: row.id,
      inputSummary: row.inputSummary,
      resultSummary: row.resultSummary,
      status: row.status,
      step: row.step,
      toolName: row.toolName,
      userId: row.userId,
      workflowId: row.workflowId,
      workflowType: row.workflowType,
    });
  }
  return rows.length;
}

function seedLearningMemory(userId: string) {
  const memory = normalizeLearningMemory({
    ...MEMORY,
    updatedAt: Date.now(),
  });
  getDatabase().prepare(`
    INSERT INTO learning_memories (owner_key, content_json, updated_at)
    VALUES (:ownerKey, :contentJson, :updatedAt)
  `).run({
    contentJson: JSON.stringify(memory),
    ownerKey: `user-${userId}`,
    updatedAt: memory.updatedAt,
  });
  return memory;
}

/**
 * 为指定演示学习者重建一条完整的 CNN 学习旅程。
 * 返回的统计信息用于脚本输出和自动化测试，不包含任何凭据。
 */
export async function seedCnnDemoLearningJourney(userId: string) {
  resetDemoLearningData(userId);
  await updateUser(userId, {
    adultConfirmed: true,
    canAccessStudio: true,
    foundationLevel: 'working',
    goalContext: CNN_PLAN_DRAFT.goal,
    learningDirection: 'computer_science',
  });
  await createLearningDiagnosis(userId, {
    answers: { conceptConfidence: 2, practiceFluency: 2, transferConfidence: 1 },
    foundationLevel: 'working',
    goal: CNN_PLAN_DRAFT.goal,
    learningDirection: 'computer_science',
  });

  const plan = await seedPlanProgress(userId);
  const memory = seedLearningMemory(userId);
  await seedChatHistory(userId, plan);
  await seedPracticeAndReview(userId, plan, memory);
  const agentWorkflowEventCount = seedAgentWorkflowEvents(userId);

  return {
    agentWorkflowEventCount,
    assessmentCount: STAGE_SEEDS.length,
    chatSessionCount: 4,
    currentStageTitle: getStage(plan, 2).title,
    passedStageCount: 2,
    planId: plan.id,
    planTitle: plan.title,
    stageCount: plan.stages.length,
  };
}
