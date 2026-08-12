export const HINT_ONLY_PATTERNS = [
  /只提示/i,
  /提示下一步/i,
  /只给提示/i,
  /不要直接给答案/i,
  /先别告诉我答案/i,
  /先不要给完整答案/i,
  /hint/i,
];

export const BRIEF_PATTERNS = [
  /简单说/i,
  /简短/i,
  /一句话/i,
  /快速/i,
  /直接说结论/i,
  /只要结论/i,
  /简要/i,
];

export const DETAILED_PATTERNS = [
  /详细/i,
  /细讲/i,
  /展开/i,
  /一步一步/i,
  /慢慢讲/i,
  /详细解释/i,
  /彻底讲/i,
  /基础很差/i,
  /推导/i,
];

export const STAGE_TUTORING_PATTERNS = [
  /开始第\s*\d+\s*阶段导学/i,
  /继续第\s*\d+\s*阶段导学/i,
  /阶段导学/i,
  /带我学/i,
  /继续学/i,
  /怎么学这个阶段/i,
  /完成标准/i,
  /学习路径/i,
];

export const PROOF_PATTERNS = [
  /证明/i,
  /为什么成立/i,
  /严格证明/i,
  /证明一下/i,
];

export const COMPARE_PATTERNS = [
  /区别/i,
  /不同/i,
  /对比/i,
  /比较/i,
  /\bvs\b/i,
  /相比/i,
];

export const PROBLEM_SOLVING_PATTERNS = [
  /怎么做/i,
  /求解/i,
  /解这道题/i,
  /这题/i,
  /求\b/i,
  /计算/i,
  /已知/i,
  /设.*求/i,
];

export const CODE_PATTERNS = [
  /代码/i,
  /实现/i,
  /编程/i,
  /算法/i,
  /复杂度/i,
  /伪代码/i,
  /python/i,
  /java(script)?/i,
  /typescript/i,
  /c\+\+/i,
  /数据结构/i,
];

export const CONCEPT_PATTERNS = [
  /什么是/i,
  /怎么理解/i,
  /含义/i,
  /原理/i,
  /概念/i,
  /为什么需要/i,
  /是什么意思/i,
];

export const FOLLOW_UP_PATTERNS = [
  /这一步/i,
  /这里/i,
  /刚才/i,
  /上面/i,
  /上一段/i,
  /那个地方/i,
  /为什么这里/i,
  /我没懂/i,
  /没听懂/i,
  /再讲/i,
  /再解释/i,
  /展开说/i,
  /细说/i,
  /这是什么意思/i,
  /怎么来的/i,
];

export const TASK_TYPE_LABELS = {
  code_impl: '算法/代码实现',
  compare: '对比辨析',
  concept_explain: '概念讲解',
  free_chat: '自由问答',
  problem_solving: '解题推导',
  proof: '证明论证',
  stage_tutoring: '学习计划阶段导学',
} as const;

export const DEPTH_LABELS = {
  brief: '简洁模式',
  detailed: '细讲模式',
  hint_only: '只提示下一步',
  standard: '标准模式',
} as const;

export const DEPTH_GUIDANCE = {
  brief: [
    '1. 先直接回答，再决定是否补一句解释。',
    '2. 尽量控制在 3 到 6 句或 2 到 4 个短要点内。',
    '3. 不要为了凑结构而铺陈过多背景。',
  ],
  detailed: [
    '1. 允许更完整地展开，但要围绕当前问题，不要跑题。',
    '2. 关键步骤、前置知识和“为什么这样做”都要补足；若涉及公式，也要补足符号含义和参数来源。',
    '3. 如果是数学或证明问题，关键推理和公式变形都不要跳步。',
  ],
  hint_only: [
    '1. 只给用户当前最需要的下一步提示或关键突破口。',
    '2. 不要直接给完整答案、最终结果或整套推导。',
    '3. 可以点出检查方向，但把主要推演留给用户自己完成。',
  ],
  standard: [
    '1. 保持结构清晰，但篇幅适中。',
    '2. 先回答当前问题，再补必要例子或解释。',
    '3. 不要机械铺开成讲义。',
  ],
} as const;

export const TASK_GUIDANCE = {
  code_impl: [
    '1. 先说背景问题和核心思想，不要一上来只给代码。',
    '2. 再拆解流程、数据结构或关键状态转移。',
    '3. 最后给简洁代码/伪代码，并补复杂度和常见坑。',
  ],
  compare: [
    '1. 先用一句话给出总区别。',
    '2. 再按 2 到 4 个关键维度对比，不要无边界铺开。',
    '3. 最后告诉用户各自适用场景和最容易混淆的点。',
  ],
  concept_explain: [
    '1. 先用 1 到 2 句话点明这个概念解决什么问题。',
    '2. 再给直觉解释，必要时再补定义、公式或关键条件；若用了公式，先翻译成自然语言。',
    '3. 尽量补一个小例子，并提醒最容易混淆的点。',
  ],
  free_chat: [
    '1. 优先自然回答当前问题。',
    '2. 只在真正有帮助时再补结构化展开。',
    '3. 保持像对话，而不是固定话术。',
  ],
  problem_solving: [
    '1. 先说清已知条件、目标和解题思路。',
    '2. 再分步推导，并说明关键步骤为什么成立；若套用了公式，要说明每个参数从哪里来，且不要省略中间变形。',
    '3. 最后给结果，并补一个自检或易错点。',
  ],
  proof: [
    '1. 先说明要证明什么以及准备采用什么证明策略。',
    '2. 证明过程按步骤推进，每一步都说明依据。',
    '3. 证明结束后，再补一句直觉解释，帮助用户真正理解。',
  ],
  stage_tutoring: [
    '1. 先说明这一阶段要解决什么问题，以及完成标准是什么。',
    '2. 告诉用户本次导学的学习路径。',
    '3. 不要只给目录，要从第一小节直接开讲。',
    '4. 结尾给一个很小的检查题或思考题确认是否跟上。',
  ],
} as const;
