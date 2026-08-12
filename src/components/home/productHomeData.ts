export const NAV_ITEMS = [
  { href: '#proof', label: '成长反馈' },
  { href: '#capabilities', label: '核心功能' },
  { href: '#portals', label: '双入口' },
] as const;

export const METRICS = [
  {
    detail: '系统把当前最该学的内容推到首页，减少盲目刷题和反复试错。',
    label: '学习路径不再迷路',
    value: '打开就学',
  },
  {
    detail: '练习结果直接回流为补强建议，完成后马上知道下一步该补什么。',
    label: '薄弱点当天看见',
    value: '练完就补',
  },
  {
    detail: '个人报告把进度、证据、卡点和建议整理清楚，复盘时不再依赖感觉。',
    label: '个人复盘有证据',
    value: '报告可追踪',
  },
] as const;

export const CAPABILITIES = [
  {
    summary: '把能力目标拆成可执行的阶段任务，打开就知道当前该学什么、为什么学。',
    tags: ['每日有方向', '进度不断线'],
    title: '成人阶段导学',
  },
  {
    summary: '根据阶段目标安排专项补强、日常练习和测评反馈，让每一道题都服务于提升。',
    tags: ['精准补强', '以练促学'],
    title: '练习与测评闭环',
  },
  {
    summary: '把学习结果整理成个人周报，卡点、证据、进度和下一步一目了然。',
    tags: ['一眼看懂', '下一步明确'],
    title: '学习报告与复盘',
  },
  {
    summary: '不会只甩答案，而是用追问、图示和推演拆开思路，把难题讲到真正会。',
    tags: ['拆解思路', '图示推演'],
    title: 'AI 学习工作台',
  },
  {
    summary: '记住已学内容、易错点和阶段进度，让后续建议持续贴合真实表现。',
    tags: ['越用越懂', '个性化建议'],
    title: '持续学习记忆',
  },
  {
    summary: '目标、AI 导学、练习与个人报告都在同一账号里完成，学习轨迹完整沉淀。',
    tags: ['一套入口', '全程追踪'],
    title: '统一账号与管理',
  },
] as const;

export const JOURNEY = [
  {
    body: '先看清当前基础、已有经验和能力目标，用起点诊断找到最值得投入的第一步。',
    step: '01',
    title: '建立起点',
  },
  {
    body: '围绕当前阶段持续带学，把概念、例题和关键追问一步步讲透。',
    step: '02',
    title: '进入阶段导学',
  },
  {
    body: '用专项补强、日常练习和阶段测评，验证自己是否真正掌握。',
    step: '03',
    title: '完成练习与测评',
  },
  {
    body: '报告自动整理结果、薄弱点和下一步建议，再把学习带回最该继续的位置。',
    step: '04',
    title: '沉淀报告与复盘',
  },
] as const;

export function buildPortals({
  studentHref,
  studioHref,
}: {
  studentHref: string;
  studioHref: string;
}) {
  return [
    {
      cta: '免费开始学习',
      description:
        '适合持续稳定提升：打开首页就看到当前焦点，接着进入导学、练习和个人报告。',
      features: ['学习首页', '阶段导学', '练习中心', '学习报告'],
      href: studentHref,
      kicker: 'Adult Learning',
      title: '成人自学平台：把每个阶段持续推进',
    },
    {
      cta: '开启深度答疑',
      description:
        '适合攻克复杂问题：需要追问难题、理解附件、做图示推演时，让 AI 把思路继续讲深、讲透。',
      features: ['自由问答', '交互式画布', '历史会话', '长期记忆'],
      href: studioHref,
      kicker: 'AI Studio',
      title: 'AI 工作台：把难题讲到真正会',
    },
  ] as const;
}
