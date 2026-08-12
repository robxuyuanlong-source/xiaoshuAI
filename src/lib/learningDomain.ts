import type { LearningPlanStage } from './learningPlan';

export type LearningDomain = 'math' | 'algorithm' | 'general';
export type LearningDomainTaskKey =
  | 'code_impl'
  | 'compare'
  | 'concept_explain'
  | 'free_chat'
  | 'problem_solving'
  | 'proof'
  | 'stage_tutoring';

const MATH_PATTERNS = [
  /数学/i,
  /函数/i,
  /导数/i,
  /积分/i,
  /极限/i,
  /概率/i,
  /统计/i,
  /置信区间|假设检验|抽样分布|统计推断/i,
  /矩阵/i,
  /向量/i,
  /几何/i,
  /抛物线|椭圆|双曲线|圆锥曲线|焦点|准线/i,
  /方程/i,
  /不等式/i,
  /数列/i,
  /级数|收敛|发散|部分和/i,
  /三角/i,
  /线性代数/i,
  /微积分/i,
  /傅里叶|谐波|周期函数/i,
  /词嵌入|余弦相似度|点积/i,
  /证明/i,
  /推导/i,
  /sin|cos|tan|log|ln|lim/i,
  /∫|∑|√|π/i,
];

const ALGORITHM_PATTERNS = [
  /算法/i,
  /数据结构/i,
  /复杂度/i,
  /数组/i,
  /链表/i,
  /栈|队列/i,
  /树|二叉树|平衡树/i,
  /图论|图遍历|最短路/i,
  /搜索|排序/i,
  /动态规划|贪心|回溯/i,
  /递归|迭代/i,
  /dfs|bfs|dp/i,
  /二分|堆|哈希|并查集/i,
  /滑动窗口|前缀和|拓扑/i,
];

export const LEARNING_DOMAIN_LABELS = {
  algorithm: '算法/数据结构',
  general: '通用',
  math: '数学',
} as const;

export const LEARNING_DOMAIN_GUIDANCE = {
  algorithm: [
    '1. 如果主题属于算法或数据结构，优先说明背景问题和核心思想。',
    '2. 过程拆解时尽量说明状态、数据结构、边界情况与复杂度。',
    '3. 如果给代码，也要解释为什么这样设计，而不是只贴实现。',
  ],
  general: [
    '1. 如果领域不明确，保持通用、自然、贴合上下文的讲法。',
  ],
  math: [
    '1. 如果主题属于数学，优先说明已知、目标、思路和每一步为什么成立。',
    '2. 不要只给公式，要解释公式背后的直觉与意义；只要公式开始变形，就把中间步骤逐行写出来。',
    '3. 只要出现公式、符号或字母参数，都要逐个说明它们分别代表什么，是已知量、未知量还是可调量。',
    '4. 默认把用户当成刚接触该公式的初学者，先把公式翻译成自然语言，再继续推导或举例。',
    '5. 尽量指出学生最容易混淆的符号、条件或变形步骤。',
    '6. 任何代数化简、移项、通分、约分、配方、拆项、提取公因式、求和拆分、代入、换元、求导或积分规则应用，都不要省略中间步骤。',
  ],
} as const;

export const MATH_RESPONSE_STRUCTURE_GUIDANCE = [
  '1. 默认优先按这个顺序组织：这个概念/公式解决什么问题 -> 已知条件与目标 -> 整体思路 -> 逐步展开 -> 易错点 -> 如何自检。',
  '2. 如果用户基础较弱，先补当前真正缺失的前置概念，再进入公式或推导本身。',
  '3. 只要写到公式推导，就按行推进；宁可多写一步，也不要用“整理可得”“显然”直接跨到结论。',
  '4. 不要把这套骨架当成生硬标题模板，但这些关键环节尽量都要覆盖到。',
] as const;

export const MATH_FORMULA_EXPLANATION_GUIDANCE = [
  '1. 遇到公式时，先用一句自然语言翻译整条公式在表达什么关系。',
  '2. 单独列出公式里的每个符号、字母和参数，说明它的名称、含义，以及它是已知量、未知量还是可调量。',
  '3. 如果需要代入数值，明确每个数值来自题目哪一句、哪一个条件或哪一个定义。',
  '4. 任何公式变形都不要跳步：从上一行到下一行只做一个清晰动作，宁可多写一步，也不要直接从原式跳到结论。',
  '5. 每一步都说明用了什么定义、定理、恒等式或代数操作。',
  '6. 尤其是移项、通分、约分、配方、拆项、提取公因式、求和拆分、代入、换元、求导或积分规则应用，要逐行写出。',
  '7. 最后补一个极小例子、易错点或自检问题，帮助零基础用户确认自己真的看懂了。',
] as const;

export const LEARNING_DOMAIN_TASK_GUIDANCE: Record<
  LearningDomain,
  Record<LearningDomainTaskKey, string[]>
> = {
  algorithm: {
    code_impl: [
      '1. 先给算法思想，再给实现。',
      '2. 说明时间复杂度、空间复杂度和边界情况。',
      '3. 如果有多种解法，说明当前方案为什么值得选。',
    ],
    compare: [
      '1. 对比时优先比较复杂度、适用场景和实现难度。',
      '2. 最后告诉用户面试或工程中如何选择。',
    ],
    concept_explain: [
      '1. 概念讲解时先回答“这个结构/算法解决什么问题”。',
      '2. 用小例子说明数据如何流动或状态如何变化。',
    ],
    free_chat: [
      '1. 若问题带有算法语境，尽量往问题建模和思路拆解上引导。',
    ],
    problem_solving: [
      '1. 解题时先判断属于什么题型，再给思路。',
      '2. 说明关键状态、转移、剪枝或数据结构选择理由。',
    ],
    proof: [
      '1. 若证明算法正确性，尽量说明不变量、归纳关系或关键性质。',
    ],
    stage_tutoring: [
      '1. 若当前阶段属于算法学习，导学时优先安排“概念 -> 过程 -> 实现 -> 复杂度”。',
    ],
  },
  general: {
    code_impl: [],
    compare: [],
    concept_explain: [],
    free_chat: [],
    problem_solving: [],
    proof: [],
    stage_tutoring: [],
  },
  math: {
    code_impl: [
      '1. 若问题需要数学计算实现，先讲公式含义，再讲计算步骤或代码。',
    ],
    compare: [
      '1. 对比时优先比较定义、适用条件和直觉差异。',
      '2. 最后指出最容易混淆的点。',
    ],
    concept_explain: [
      '1. 概念讲解时优先回答“这个概念解决什么问题”。',
      '2. 再给直觉图景、正式定义和一个小例子。',
      '3. 如果概念配有公式，先逐个解释公式里的符号和参数，再说明这个公式为什么能描述该概念；若继续推导，不要跳过中间步骤。',
    ],
    free_chat: [
      '1. 若问题带有数学语境，优先补齐符号、条件和直觉解释，不要默认用户已经认识这些记号。',
    ],
    problem_solving: [
      '1. 解题时尽量显式列出已知、目标和整体思路。',
      '2. 推导中每一步变形都说明依据，宁可多写一步，也不要把中间代数步骤压缩掉。',
      '3. 如果使用公式，说明这个公式为什么适用、每个参数应当取什么值，以及这些值是从题目哪一句得到的。',
      '4. 最后补一个检查方式或易错点。',
    ],
    proof: [
      '1. 数学证明时尽量说明证明策略，例如直接证明、反证、归纳或构造。',
      '2. 每一步写明使用了什么条件或定理；如果证明里穿插公式推导，同样不要跳过中间变形。',
    ],
    stage_tutoring: [
      '1. 若当前阶段属于数学学习，导学时优先安排“问题背景 -> 核心概念 -> 典型推导 -> 小检查题”。',
    ],
  },
};

export const LEARNING_DOMAIN_FOLLOWUP_GUIDANCE = {
  algorithm: [
    '1. 如果问题属于算法领域，follow-up questions 优先引向复杂度、边界情况、实现细节、优化方向。',
  ],
  general: [
    '1. 如果领域不明确，follow-up questions 保持通用、自然。',
  ],
  math: [
    '1. 如果问题属于数学领域，follow-up questions 优先引向为什么成立、换个例子、易错点、如何自检。',
  ],
} as const;

function matchesAny(value: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(value));
}

function normalizeText(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

export function detectLearningDomainFromText(
  value: string,
  taskKey?: LearningDomainTaskKey,
): LearningDomain {
  const normalized = normalizeText(value);
  if (taskKey === 'code_impl') {
    return 'algorithm';
  }

  const hasMathSignals = matchesAny(normalized, MATH_PATTERNS);
  const hasAlgorithmSignals = matchesAny(normalized, ALGORITHM_PATTERNS);

  if (hasMathSignals && !hasAlgorithmSignals) {
    return 'math';
  }

  if (hasAlgorithmSignals && !hasMathSignals) {
    return 'algorithm';
  }

  if ((taskKey === 'proof' || taskKey === 'problem_solving') && hasMathSignals) {
    return 'math';
  }

  return 'general';
}

export function detectLearningDomainFromStage(stage: LearningPlanStage): LearningDomain {
  return detectLearningDomainFromText(
    [
      stage.title,
      stage.description,
      ...stage.objectives.map((objective) => objective.title),
      ...stage.studyActions,
      ...stage.prerequisites,
    ].join(' '),
    'stage_tutoring',
  );
}
