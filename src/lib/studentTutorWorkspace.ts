import type { StudentAgeTheme } from './studentAgeTheme';

export interface StudentTutorWorkspaceConfig {
  artifactToggleLabel: {
    closed: string;
    open: string;
  };
  footerHints: string[];
  headerEyebrow: string;
  headerTitle: string;
  inputPlaceholder: string;
  introDescription: string;
  introEyebrow: string;
  introTitle: string;
  mobilePrompts: string[];
  newConversationLabel: string;
  sessionListTitle: string;
  showTeachingModePicker: boolean;
  showTeachingModeStatus: boolean;
  showMobilePromptStrip: boolean;
  stageUnit: '关' | '阶段';
  welcomeMessage: string;
}

const WORKSPACE_CONFIG: Record<StudentAgeTheme, StudentTutorWorkspaceConfig> = {
  junior: {
    artifactToggleLabel: {
      closed: '展开小画布',
      open: '收起小画布',
    },
    footerHints: [
      'Enter 发送',
      'Shift + Enter 换行',
      '支持上传图片、PDF、Word',
      '不会就直接说“我卡住了”',
    ],
    headerEyebrow: '今天这一关',
    headerTitle: '今天的小挑战',
    inputPlaceholder: '把不会的这一步告诉我，或者直接回答上面的题。',
    introDescription:
      '不用切来切去。先看今天这一关，做完这一小步，我们再继续下一步。',
    introEyebrow: '今日学习',
    introTitle: '今天先过这一关',
    mobilePrompts: [
      '先告诉我这一关要做什么。',
      '先出一道很小的检查题。',
      '我卡在这一步了，带我慢慢做。',
    ],
    newConversationLabel: '新问题',
    sessionListTitle: '学习脚印',
    showTeachingModePicker: false,
    showTeachingModeStatus: false,
    showMobilePromptStrip: false,
    stageUnit: '关',
    welcomeMessage: `你好呀，我是晓数，我们今天一起过一小关。

你不用一次看很多内容。我会先告诉你今天先做什么，再陪你做一个小练习；如果卡住了，直接告诉我“我卡住了”就可以。`,
  },
  teen: {
    artifactToggleLabel: {
      closed: '展开右侧画布',
      open: '收起右侧画布',
    },
    footerHints: [
      'Enter 发送',
      'Shift + Enter 换行',
      '支持上传图片、PDF、Word',
      '支持显式教学模式切换',
      '支持持续追问与深入拆解',
    ],
    headerEyebrow: 'Student Tutor',
    headerTitle: '学生阶段导学',
    inputPlaceholder: '输入你的问题，例如：请帮我理解牛顿迭代法。',
    introDescription: '先看下一步，做完再继续。这里不会一次塞很多内容。',
    introEyebrow: '今日学习',
    introTitle: '今天先做什么',
    mobilePrompts: [
      '继续当前阶段导学，先告诉我今天最该学什么。',
      '围绕我当前最薄弱的一点，先给一个最小例子再带我自检。',
      '先给我一题很小的阶段自检题，再根据我的回答继续追问。',
    ],
    newConversationLabel: '新提问',
    sessionListTitle: '学习记录',
    showTeachingModePicker: true,
    showTeachingModeStatus: true,
    showMobilePromptStrip: true,
    stageUnit: '阶段',
    welcomeMessage: `你好，我是晓数，欢迎来到学生阶段导学。

你可以把这里当成一位会持续带学的老师：我会围绕你当前阶段的目标，帮你拆解概念、安排小步练习、发现卡点，并尽量把每一步都讲得更适合学生自己跟上。`,
  },
  senior: {
    artifactToggleLabel: {
      closed: '展开右侧画布',
      open: '收起右侧画布',
    },
    footerHints: [
      'Enter 发送',
      'Shift + Enter 换行',
      '支持上传图片、PDF、Word',
      '支持显式教学模式切换',
      '建议围绕当前目标连续追问',
    ],
    headerEyebrow: 'Learning Desk',
    headerTitle: '学生学习工作台',
    inputPlaceholder: '输入你当前卡住的问题，例如：请先检查我这一步为什么推不下去。',
    introDescription: '把当前目标、导学、练习和记录集中在一起，减少来回切换。',
    introEyebrow: '当前学习',
    introTitle: '先推进最重要的一步',
    mobilePrompts: [
      '根据我当前阶段，先告诉我今天最值得推进的一步。',
      '围绕当前卡点给一个最小反例，再让我自己改一遍。',
      '先用一题小检查确认我是不是已经能独立完成这一步。',
    ],
    newConversationLabel: '新问题',
    sessionListTitle: '学习记录',
    showTeachingModePicker: true,
    showTeachingModeStatus: true,
    showMobilePromptStrip: true,
    stageUnit: '阶段',
    welcomeMessage: `你好，我是晓数，欢迎来到学生学习工作台。

这里会围绕你当前目标、阶段任务和最近卡点持续推进，尽量把解释、练习、自检和复盘串成一个更高效的闭环。`,
  },
};

export function getStudentTutorWorkspaceConfig(
  studentTheme: StudentAgeTheme = 'teen',
) {
  return WORKSPACE_CONFIG[studentTheme];
}

export function formatStudentTutorStageLabel(
  studentTheme: StudentAgeTheme,
  stageIndex: number,
) {
  return `第 ${stageIndex + 1} ${getStudentTutorWorkspaceConfig(studentTheme).stageUnit}`;
}

export function formatStudentTutorKickoffLabel(
  action: '开始' | '继续',
  studentTheme: StudentAgeTheme,
  stageIndex: number,
  stageTitle: string,
) {
  return `${action}${formatStudentTutorStageLabel(studentTheme, stageIndex)}导学：${stageTitle}`;
}

export function formatJuniorTutorCopy(text: string) {
  return text
    .replace(/第\s*(\d+)\s*阶段/g, '第 $1 关')
    .replace(/开始当前阶段/g, '开始这一关')
    .replace(/继续当前阶段/g, '继续这一关')
    .replace(/回顾这一阶段/g, '回看这一关')
    .replace(/当前阶段/g, '当前这一关')
    .replace(/这一阶段/g, '这一关')
    .replace(/前一阶段/g, '前一关')
    .replace(/下一阶段/g, '下一关');
}
