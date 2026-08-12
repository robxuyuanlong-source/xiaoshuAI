import type { ChatMessageWarning } from './chatMessageMetadata';
import {
  getLocalInteractiveTemplateRegistration,
  hasLocalInteractiveTemplateRegistration,
} from './localInteractiveTemplateRegistry.ts';

export const INTERACTIVE_TEMPLATE_LANGUAGE = 'interactive-template';

interface InteractiveTemplateSpec {
  config?: Record<string, unknown>;
  observationPrompt?: string;
  subtitle?: string;
  templateId?: string;
  title?: string;
}

export interface ResolvedInteractiveTemplate {
  html: string;
  title: string;
}

function normalizeText(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function normalizeSpec(raw: unknown) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as InteractiveTemplateSpec;
  const config =
    candidate.config && typeof candidate.config === 'object'
      ? candidate.config
      : {};

  return {
    config,
    observationPrompt: normalizeText(candidate.observationPrompt),
    subtitle: normalizeText(candidate.subtitle),
    templateId: normalizeText(candidate.templateId),
    title: normalizeText(candidate.title),
  };
}

export function supportsLocalInteractiveTemplate(templateId: string) {
  return hasLocalInteractiveTemplateRegistration(templateId);
}

export function createInteractiveTemplatePlaceholder(index: number) {
  return {
    html: `<title>交互模板 ${index + 1}</title><div></div>`,
    title: `交互模板 ${index + 1}`,
  };
}

export function createInteractiveTemplateWarning(message: string): ChatMessageWarning {
  return {
    code: 'invalid_artifact',
    message,
  };
}

export function resolveInteractiveTemplate(code: string): ResolvedInteractiveTemplate | null {
  let parsed: unknown;

  try {
    parsed = JSON.parse(code);
  } catch {
    return null;
  }

  const spec = normalizeSpec(parsed);
  if (!spec?.templateId || !supportsLocalInteractiveTemplate(spec.templateId)) {
    return null;
  }

  const registration = getLocalInteractiveTemplateRegistration(spec.templateId);
  if (!registration) {
    return null;
  }

  const templateConfig = {
    ...spec.config,
    observationPrompt: spec.observationPrompt,
    subtitle: spec.subtitle,
    title: spec.title,
  };

  return {
    html: registration.render(templateConfig),
    title: spec.title || registration.defaultTitle,
  };
}
