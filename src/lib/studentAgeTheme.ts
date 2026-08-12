/**
 * 学习者外观标记。
 *
 * 成人自学版的每个学习页面都固定传入 'senior'，这里只保留类名映射。
 * 原先按年级 / 学段推导少儿主题的 getStudentAgeTheme 已随家长与少儿场景一并移除：
 * 成人产品不需要、也不应该从学习资料里推断未成年人身份。
 */

export type StudentAgeTheme = 'junior' | 'teen' | 'senior';

export function getStudentAgeThemeClassName(theme: StudentAgeTheme) {
  return `theme-student-${theme}`;
}
