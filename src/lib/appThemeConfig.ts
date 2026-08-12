export type AppTheme = 'balanced' | 'classic' | 'sage' | 'vivid';

const APP_THEMES = new Set<AppTheme>(['balanced', 'classic', 'sage', 'vivid']);

export const APP_THEME_OPTIONS = [
  {
    description: '清爽的浅绿色学习桌面，适合长时间阅读，并保留少量珊瑚色与琥珀色状态提示。',
    label: '清新绿',
    value: 'sage',
  },
  {
    description: '更温暖、更柔和，适合偏长阅读和复盘的成人学习场景。',
    label: '平衡暖风版',
    value: 'balanced',
  },
  {
    description: '保留现在这套安静、稳重、偏学习工作台的视觉语言。',
    label: '经典版',
    value: 'classic',
  },
  {
    description: '更强调品牌感、渐变层次和产品包装感，但不改业务功能。',
    label: '品牌活力版',
    value: 'vivid',
  },
] as const satisfies ReadonlyArray<{
  description: string;
  label: string;
  value: AppTheme;
}>;

export function isAppTheme(value: unknown): value is AppTheme {
  return typeof value === 'string' && APP_THEMES.has(value as AppTheme);
}

export function normalizeAppTheme(value: unknown): AppTheme {
  return isAppTheme(value) ? value : 'sage';
}
