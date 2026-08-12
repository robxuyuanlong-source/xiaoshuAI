export interface LocalInteractiveTemplateExample {
  config: Record<string, unknown>;
  subtitle: string;
  title: string;
}

export interface LocalInteractiveTemplateRegistration {
  defaultTitle: string;
  example: LocalInteractiveTemplateExample;
  presetHelp: string;
  render: (config: Record<string, unknown>) => string;
}
