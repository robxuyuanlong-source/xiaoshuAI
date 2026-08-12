'use client';

import type {
  ModelConfigSnapshot,
  ModelConfigSource,
} from '@/lib/modelConfigShared';

interface AdminModelRuntimeCardProps {
  config: ModelConfigSnapshot;
  isPending: boolean;
  onClearActive: () => void;
}

const SOURCE_LABELS: Record<ModelConfigSource, string> = {
  default: '项目默认值',
  environment: '环境变量',
  legacy: '旧版模型覆盖',
  profile: '已保存配置',
};

function displayValue(value: string | null, fallback = '未配置') {
  return value || fallback;
}

export default function AdminModelRuntimeCard({
  config,
  isPending,
  onClearActive,
}: AdminModelRuntimeCardProps) {
  const activeProfile = config.profiles.find(
    (profile) => profile.id === config.activeProfileId,
  );

  return (
    <section className="claude-card rounded-[2rem] p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
            Model Runtime
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]">
            当前生效配置
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
            模型、reasoning_effort、Base URL 和 API Key 都会从这里进入后端请求；密钥仅在服务端解密使用。
          </p>
        </div>
        <span className="claude-accent-pill inline-flex rounded-full px-3 py-1 text-xs">
          {SOURCE_LABELS[config.source]}
        </span>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <p className="text-xs text-[var(--claude-text-500)]">配置名称</p>
          <p className="mt-2 break-all text-sm font-semibold text-[var(--claude-text-100)]">
            {activeProfile?.name ?? SOURCE_LABELS[config.source]}
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <p className="text-xs text-[var(--claude-text-500)]">模型 ID</p>
          <p className="mt-2 break-all text-sm font-semibold text-[var(--claude-text-100)]">
            {config.model}
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <p className="text-xs text-[var(--claude-text-500)]">reasoning_effort</p>
          <p className="mt-2 break-all text-sm font-semibold text-[var(--claude-text-100)]">
            {displayValue(config.reasoningEffort)}
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <p className="text-xs text-[var(--claude-text-500)]">Base URL</p>
          <p className="mt-2 break-all text-sm font-semibold text-[var(--claude-text-100)]">
            {displayValue(config.baseUrl, '官方默认')}
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4">
          <p className="text-xs text-[var(--claude-text-500)]">API Key</p>
          <p className="mt-2 break-all text-sm font-semibold text-[var(--claude-text-100)]">
            {displayValue(config.apiKeyMasked)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-[1.4rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-4 text-sm text-[var(--claude-text-300)] lg:flex-row lg:items-center lg:justify-between">
        <p>
          环境变量：模型 {displayValue(config.envModel, config.defaultModel)} / Base URL{' '}
          {displayValue(config.envBaseUrl, '官方默认')} / API Key{' '}
          {config.envApiKeyConfigured ? '已配置' : '未配置'} / reasoning_effort{' '}
          {displayValue(config.envReasoningEffort)}
        </p>
        <button
          className="claude-button-secondary rounded-full px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPending || !config.activeProfileId}
          onClick={onClearActive}
          type="button"
        >
          停用已保存配置
        </button>
      </div>
    </section>
  );
}
