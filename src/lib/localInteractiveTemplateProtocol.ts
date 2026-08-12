import type { InteractiveTemplate } from './interactiveTemplateLibrary.ts';
import { getLocalInteractiveTemplateRegistration } from './localInteractiveTemplateRegistry.ts';

export function buildLocalInteractiveTemplateProtocolPrompt(
  template: InteractiveTemplate,
) {
  const registration = getLocalInteractiveTemplateRegistration(template.id);
  if (!registration) {
    return null;
  }

  const example = JSON.stringify(
    {
      ...registration.example,
      templateId: template.id,
    },
    null,
    2,
  );

  return [
    '本轮优先不要直接手写 interactive-html，而是优先输出一个 `interactive-template` 代码块，让系统使用本地稳定模板生成高质量画布。',
    'interactive-template 规则：',
    '1. 代码块内容必须是合法 JSON，不要写注释，不要写解释文字。',
    '2. 顶层字段只使用：`templateId`、`title`、`subtitle`、`observationPrompt`、`config`。',
    `3. templateId 必须是 \`${template.id}\`。`,
    registration.presetHelp,
    '4. 如果你无法用这组字段表达用户需求，再退回 interactive-html。',
    '',
    '示例：',
    '```interactive-template',
    example,
    '```',
  ].join('\n');
}
