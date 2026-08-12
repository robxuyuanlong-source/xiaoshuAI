'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  normalizeApiKey,
  normalizeBaseUrl,
  normalizeModelName,
  normalizeProfileName,
  normalizeReasoningEffort,
  type ModelConfigSnapshot,
  type ModelProfilePayload,
} from '@/lib/modelConfigShared';
import AdminModelProfileForm, {
  type AdminModelProfileDraft,
} from './AdminModelProfileForm';
import AdminModelProfileList from './AdminModelProfileList';
import AdminModelRuntimeCard from './AdminModelRuntimeCard';

interface AdminModelPanelProps {
  initialConfig: ModelConfigSnapshot;
}

const IMPACT_ITEMS = [
  'AI 工作台实时对话',
  '长期记忆自动更新',
  '学习计划与阶段测评生成',
  '阶段测评批改与进度复盘',
  '长对话摘要刷新',
];

function createBlankDraft(config: ModelConfigSnapshot): AdminModelProfileDraft {
  return {
    apiKey: '',
    baseUrl: config.baseUrl ?? config.envBaseUrl ?? '',
    id: null,
    model: config.model,
    name: '',
    reasoningEffort: config.reasoningEffort ?? config.envReasoningEffort ?? '',
  };
}

function isValidDraft(draft: AdminModelProfileDraft) {
  const hasValidBaseUrl =
    !draft.baseUrl.trim() || Boolean(normalizeBaseUrl(draft.baseUrl));
  const hasValidReasoningEffort =
    !draft.reasoningEffort.trim() ||
    Boolean(normalizeReasoningEffort(draft.reasoningEffort));

  return Boolean(
    normalizeProfileName(draft.name) &&
      normalizeModelName(draft.model) &&
      (draft.id
        ? !draft.apiKey.trim() || normalizeApiKey(draft.apiKey)
        : normalizeApiKey(draft.apiKey)) &&
      hasValidBaseUrl &&
      hasValidReasoningEffort,
  );
}

async function readConfigPayload(response: Response) {
  const payload = (await response.json()) as {
    config?: ModelConfigSnapshot;
    error?: string;
  };

  if (!response.ok || !payload.config) {
    throw new Error(payload.error || '模型配置操作失败。');
  }

  return payload.config;
}

export default function AdminModelPanel({
  initialConfig,
}: AdminModelPanelProps) {
  const router = useRouter();
  const [config, setConfig] = useState(initialConfig);
  const [draft, setDraft] = useState(() => createBlankDraft(initialConfig));
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();
  const canSubmit = isValidDraft(draft);

  function applyConfig(nextConfig: ModelConfigSnapshot, message: string) {
    setConfig(nextConfig);
    setFeedback(message);
    router.refresh();
  }

  function runConfigAction(
    action: () => Promise<{ config: ModelConfigSnapshot; message: string }>,
  ) {
    startTransition(async () => {
      try {
        setFeedback('');
        const result = await action();
        applyConfig(result.config, result.message);
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '模型配置操作失败。');
      }
    });
  }

  function handleSubmit() {
    const profile: ModelProfilePayload = {
      apiKey: draft.apiKey,
      baseUrl: draft.baseUrl,
      id: draft.id ?? undefined,
      model: draft.model,
      name: draft.name,
      reasoningEffort: draft.reasoningEffort,
    };

    runConfigAction(async () => {
      const response = await fetch('/api/admin/model-config', {
        body: JSON.stringify({ activate: true, profile }),
        headers: { 'Content-Type': 'application/json' },
        method: draft.id ? 'PATCH' : 'POST',
      });
      const nextConfig = await readConfigPayload(response);
      setDraft(createBlankDraft(nextConfig));
      return { config: nextConfig, message: `已启用配置：${profile.name}` };
    });
  }

  function handleActivate(profileId: string) {
    runConfigAction(async () => {
      const response = await fetch('/api/admin/model-config', {
        body: JSON.stringify({ activeProfileId: profileId }),
        headers: { 'Content-Type': 'application/json' },
        method: 'PATCH',
      });
      const nextConfig = await readConfigPayload(response);
      const activeProfile = nextConfig.profiles.find(
        (profile) => profile.id === nextConfig.activeProfileId,
      );
      return {
        config: nextConfig,
        message: `已切换为：${activeProfile?.name ?? nextConfig.model}`,
      };
    });
  }

  function handleClearActive() {
    runConfigAction(async () => {
      const response = await fetch('/api/admin/model-config', {
        body: JSON.stringify({ clearActive: true }),
        headers: { 'Content-Type': 'application/json' },
        method: 'PATCH',
      });
      const nextConfig = await readConfigPayload(response);
      return { config: nextConfig, message: '已停用已保存配置，恢复环境变量/默认值。' };
    });
  }

  function handleDelete(profileId: string) {
    if (!window.confirm('确定删除这套模型配置吗？')) {
      return;
    }

    runConfigAction(async () => {
      const response = await fetch('/api/admin/model-config', {
        body: JSON.stringify({ profileId }),
        headers: { 'Content-Type': 'application/json' },
        method: 'DELETE',
      });
      const nextConfig = await readConfigPayload(response);
      return { config: nextConfig, message: '已删除模型配置。' };
    });
  }

  return (
    <section className="space-y-5">
      <AdminModelRuntimeCard
        config={config}
        isPending={isPending}
        onClearActive={handleClearActive}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]">
        <AdminModelProfileForm
          canSubmit={canSubmit}
          draft={draft}
          isPending={isPending}
          onDraftChange={setDraft}
          onReset={() => setDraft(createBlankDraft(config))}
          onSubmit={handleSubmit}
        />
        <AdminModelProfileList
          activeProfileId={config.activeProfileId}
          isPending={isPending}
          onActivate={handleActivate}
          onDelete={handleDelete}
          onEdit={setDraft}
          profiles={config.profiles}
        />
      </div>

      <aside className="claude-soft-card rounded-[2rem] p-6">
        <p className="text-sm font-semibold text-[var(--claude-text-100)]">
          影响范围
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {IMPACT_ITEMS.map((item) => (
            <div
              className="rounded-[1.1rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm text-[var(--claude-text-300)]"
              key={item}
            >
              {item}
            </div>
          ))}
        </div>
      </aside>

      {feedback ? (
        <p className="text-sm text-[var(--claude-text-500)]">{feedback}</p>
      ) : null}
    </section>
  );
}
