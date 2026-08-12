const PLANTUML_LANGUAGES = new Set(['plantuml', 'puml']);

export function isPlantUmlLanguage(language: string) {
  return PLANTUML_LANGUAGES.has(language.trim().toLowerCase());
}
