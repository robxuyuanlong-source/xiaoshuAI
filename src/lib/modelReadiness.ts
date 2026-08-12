/**
 * 模型可用性状态与复现提示文案。
 *
 * 手册红线要求“评委按 README 能复现核心 Demo”。如果克隆仓库后没有配置模型 Key，
 * 界面必须立刻说明当前处于什么状态、下一步做什么，而不是让人对着报错的输入框猜。
 * 这里只放纯函数，便于测试；实际的环境读取在 ModelReadinessBanner 里完成。
 */

export type ModelReadinessState = 'configured' | 'demo' | 'unconfigured';

export interface ModelReadinessNotice {
  detail: string;
  severity: 'info' | 'warning';
  steps: string[];
  title: string;
}

export function resolveModelReadinessState(input: {
  demoMode: boolean;
  hasApiKey: boolean;
}): ModelReadinessState {
  if (input.demoMode) {
    return 'demo';
  }

  return input.hasApiKey ? 'configured' : 'unconfigured';
}

/** 已配置真实模型时返回 null，横幅不渲染任何内容。 */
export function getModelReadinessNotice(state: ModelReadinessState): ModelReadinessNotice | null {
  if (state === 'configured') {
    return null;
  }

  if (state === 'demo') {
    return {
      detail:
        '当前为离线演示模式（DEMO_MODE=true）。导学回答、阶段计划与测评判分都来自内置演示数据，不会调用真实模型，因此结果固定、可复现。',
      severity: 'info',
      steps: [
        '想看真实模型效果：在 .env 中配置 OPENAI_API_KEY，把 DEMO_MODE 改为 false，然后重启服务。',
        '演示账号与完整学习记录可用 npm run demo:seed:cnn 重新生成。',
      ],
      title: '离线演示模式',
    };
  }

  return {
    detail:
      '尚未配置模型 API Key，因此导学对话、计划生成与测评判分会返回错误。其余界面、数据与 Agent 轨迹仍可浏览。',
    severity: 'warning',
    steps: [
      '复制 .env.example 为 .env，填写 OPENAI_API_KEY（如使用兼容网关，同时填写 OPENAI_BASE_URL），然后重启服务。',
      '或以管理员登录后在「管理 → 模型设置」中填写，无需重启。',
      '只想在没有 Key 的情况下走通完整流程：用 DEMO_MODE=true 启动，全部环节走内置演示数据。',
    ],
    title: 'AI 功能暂不可用：缺少模型 API Key',
  };
}
