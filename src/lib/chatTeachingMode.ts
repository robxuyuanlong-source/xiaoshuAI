export type ChatTeachingMode =
  | 'auto'
  | 'intuition'
  | 'exam'
  | 'proof'
  | 'code'
  | 'hint';

export interface ChatTeachingModeOption {
  description: string;
  label: string;
  value: ChatTeachingMode;
}

export const CHAT_TEACHING_MODE_OPTIONS: ChatTeachingModeOption[] = [
  { value: 'auto', label: '自动', description: '让系统按问题类型自动选择讲法' },
  { value: 'intuition', label: '直觉讲解', description: '优先类比、例子和直观理解' },
  { value: 'exam', label: '考试解题', description: '更偏步骤、得分点和标准解法' },
  { value: 'proof', label: '严格证明', description: '更强调条件、依据和严谨推理' },
  { value: 'code', label: '代码实现', description: '更强调算法思路、实现与复杂度' },
  { value: 'hint', label: '只提示一步', description: '不给完整答案，只提示当前下一步' },
];

export const CHAT_TEACHING_MODE_GUIDANCE: Record<ChatTeachingMode, string[]> = {
  auto: [
    '1. 没有显式模式限制时，按问题类型自动选择最合适的讲法。',
    '2. 优先保持自然、贴合上下文的教学节奏。',
  ],
  intuition: [
    '1. 优先用直觉、类比、图景和小例子建立理解。',
    '2. 公式或正式定义可以补，但不要一上来就堆抽象表述。',
  ],
  exam: [
    '1. 更偏标准解题路径、得分点、步骤顺序和常见题型。',
    '2. 表达可以更利于考试/面试复现，但不要省略关键理由。',
  ],
  proof: [
    '1. 更强调条件、结论、证明策略和每一步依据。',
    '2. 语言保持严谨，避免仅用直觉替代证明本身。',
  ],
  code: [
    '1. 更强调问题建模、算法思路、实现细节与复杂度。',
    '2. 若合适，可以补伪代码或真实代码，但先讲清思路。',
  ],
  hint: [
    '1. 只给当前最关键的下一步提示或突破口。',
    '2. 不要直接给完整答案、最终公式或完整代码。',
  ],
};

export const CHAT_TEACHING_MODE_FOLLOWUP_GUIDANCE: Record<ChatTeachingMode, string[]> = {
  auto: [
    '1. follow-up questions 按当前回答的主线自然延伸。',
    '2. 问题要具体，不要空泛重复。',
  ],
  intuition: [
    '1. follow-up questions 优先引向“为什么”“换个例子”“直觉图景”“最易混淆点”。',
    '2. 少问纯形式化问题，多问帮助建立感觉的问题。',
  ],
  exam: [
    '1. follow-up questions 优先引向“得分点”“标准步骤”“常见失分点”“变式题”。',
    '2. 问题要利于考试或面试复盘。',
  ],
  proof: [
    '1. follow-up questions 优先引向“哪一步用到了什么条件”“有没有更严谨写法”“还能怎么证”。',
    '2. 问题要强调逻辑依据和证明结构。',
  ],
  code: [
    '1. follow-up questions 优先引向“复杂度”“边界情况”“如何实现”“如何优化”。',
    '2. 问题要服务实现和工程理解。',
  ],
  hint: [
    '1. follow-up questions 优先引向“下一步该看哪里”“我该先验证什么”“这一小步怎么做”。',
    '2. 不要生成直接暴露完整答案的问题。',
  ],
};

export const CHAT_TEACHING_MODE_RESPONSE_STYLE: Record<ChatTeachingMode, string[]> = {
  auto: [
    '1. 让任务类型决定主体讲法，模式本身不过度干预。',
  ],
  intuition: [
    '1. 可以先给生活类比、视觉图景或极小例子，再补形式化表述。',
    '2. 若必须给公式，也要先解释公式背后的意思。',
  ],
  exam: [
    '1. 回答里尽量体现解题顺序、判断依据和检查点。',
    '2. 如果有结果，尽量告诉用户写题时应如何组织答案。',
  ],
  proof: [
    '1. 回答里尽量显式区分结论、条件、证明策略和证明过程。',
    '2. 能说明“这一步依赖什么前提”时尽量说明。',
  ],
  code: [
    '1. 回答里尽量区分问题建模、核心算法、实现细节和复杂度。',
    '2. 如适合，可补伪代码或真实代码，但先讲思路。',
  ],
  hint: [
    '1. 回答尽量以问题、提醒或局部线索的形式推进。',
    '2. 避免把用户没做的部分直接代做完。',
  ],
};

export function normalizeChatTeachingMode(value: unknown): ChatTeachingMode {
  switch (value) {
    case 'intuition':
    case 'exam':
    case 'proof':
    case 'code':
    case 'hint':
      return value;
    default:
      return 'auto';
  }
}

export function getChatTeachingModeLabel(mode: ChatTeachingMode) {
  return (
    CHAT_TEACHING_MODE_OPTIONS.find((option) => option.value === mode)?.label ??
    '自动'
  );
}

export function getChatTeachingModeDescription(mode: ChatTeachingMode) {
  return (
    CHAT_TEACHING_MODE_OPTIONS.find((option) => option.value === mode)?.description ??
    '让系统按问题类型自动选择讲法'
  );
}
