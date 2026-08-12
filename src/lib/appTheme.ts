import { getDatabase } from './database';
import {
  normalizeAppTheme,
  type AppTheme,
} from './appThemeConfig.ts';

export { APP_THEME_OPTIONS } from './appThemeConfig.ts';
export { isAppTheme, normalizeAppTheme, type AppTheme } from './appThemeConfig.ts';

const APP_THEME_KEY = 'app_theme';

export function readAppTheme() {
  const row = getDatabase()
    .prepare('SELECT value FROM app_meta WHERE key = :key')
    .get<{ value: string }>({ key: APP_THEME_KEY });

  return normalizeAppTheme(row?.value);
}

export function saveAppTheme(theme: AppTheme) {
  const nextTheme = normalizeAppTheme(theme);

  getDatabase()
    .prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (:key, :value)')
    .run({
      key: APP_THEME_KEY,
      value: nextTheme,
    });

  return nextTheme;
}
