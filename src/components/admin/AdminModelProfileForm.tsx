'use client';

import {
  MODEL_API_KEY_MAX_LENGTH,
  MODEL_BASE_URL_MAX_LENGTH,
  MODEL_NAME_MAX_LENGTH,
  MODEL_PROFILE_NAME_MAX_LENGTH,
  MODEL_REASONING_EFFORT_MAX_LENGTH,
} from '@/lib/modelConfigShared';

export interface AdminModelProfileDraft {
  apiKey: string;
  baseUrl: string;
  id: string | null;
  model: string;
  name: string;
  reasoningEffort: string;
}

interface AdminModelProfileFormProps {
  canSubmit: boolean;
  draft: AdminModelProfileDraft;
  isPending: boolean;
  onDraftChange: (draft: AdminModelProfileDraft) => void;
  onReset: () => void;
  onSubmit: () => void;
}

function updateDraft(
  draft: AdminModelProfileDraft,
  key: keyof AdminModelProfileDraft,
  value: string,
) {
  return { ...draft, [key]: value };
}

export default function AdminModelProfileForm({
  canSubmit,
  draft,
  isPending,
  onDraftChange,
  onReset,
  onSubmit,
}: AdminModelProfileFormProps) {
  return (
    <section className="claude-card rounded-[2rem] p-6">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--claude-accent)]">
          Provider Profile
        </p>
        <h3 className="text-xl font-semibold text-[var(--claude-text-100)]">
          {draft.id ? '编辑配置' : '新增配置'}
        </h3>
        <p className="text-sm leading-6 text-[var(--claude-text-500)]">
          保存后会自动切换为这套配置，方便在不同服务商、模型或密钥之间快速切换。
        </p>
      </div>

      <div className="mt-5 grid gap-4">
        <label className="grid gap-2 text-sm font-semibold text-[var(--claude-text-100)]">
          配置名称
          <input
            className="rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm outline-none transition focus:border-[color:var(--claude-border-strong)]"
            maxLength={MODEL_PROFILE_NAME_MAX_LENGTH}
            onChange={(event) =>
              onDraftChange(updateDraft(draft, 'name', event.target.value))
            }
            placeholder="例如：OpenAI 官方 / 内网代理 / 备用服务商"
            type="text"
            value={draft.name}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-[var(--claude-text-100)]">
          模型 ID
          <input
            className="rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm outline-none transition focus:border-[color:var(--claude-border-strong)]"
            maxLength={MODEL_NAME_MAX_LENGTH}
            onChange={(event) =>
              onDraftChange(updateDraft(draft, 'model', event.target.value))
            }
            placeholder="gpt-4o-mini"
            type="text"
            value={draft.model}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-[var(--claude-text-100)]">
          reasoning_effort
          <input
            className="rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm outline-none transition focus:border-[color:var(--claude-border-strong)]"
            maxLength={MODEL_REASONING_EFFORT_MAX_LENGTH}
            onChange={(event) =>
              onDraftChange(
                updateDraft(draft, 'reasoningEffort', event.target.value),
              )
            }
            placeholder="low / medium / high / xhigh，留空则不传"
            type="text"
            value={draft.reasoningEffort}
          />
          <span className="text-xs font-normal leading-5 text-[var(--claude-text-500)]">
            可填 none、minimal、low、medium、high、xhigh；只有支持该参数的模型才会生效。
          </span>
        </label>
        <label className="grid gap-2 text-sm font-semibold text-[var(--claude-text-100)]">
          Base URL
          <input
            className="rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm outline-none transition focus:border-[color:var(--claude-border-strong)]"
            maxLength={MODEL_BASE_URL_MAX_LENGTH}
            onChange={(event) =>
              onDraftChange(updateDraft(draft, 'baseUrl', event.target.value))
            }
            placeholder="https://api.openai.com/v1"
            type="text"
            value={draft.baseUrl}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-[var(--claude-text-100)]">
          API Key
          <input
            className="rounded-[1.2rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 text-sm outline-none transition focus:border-[color:var(--claude-border-strong)]"
            maxLength={MODEL_API_KEY_MAX_LENGTH}
            onChange={(event) =>
              onDraftChange(updateDraft(draft, 'apiKey', event.target.value))
            }
            autoComplete="new-password"
            placeholder={draft.id ? '留空表示继续使用现有密钥' : 'sk-...'}
            type="password"
            value={draft.apiKey}
          />
          <span className="text-xs font-normal leading-5 text-[var(--claude-text-500)]">
            保存后仅显示末四位；密钥会在服务端加密存储，不会返回浏览器。
          </span>
        </label>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          className="claude-button-primary rounded-full px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPending || !canSubmit}
          onClick={onSubmit}
          type="button"
        >
          {isPending ? '保存中...' : draft.id ? '保存并切换' : '新增并切换'}
        </button>
        <button
          className="claude-button-secondary rounded-full px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPending}
          onClick={onReset}
          type="button"
        >
          清空表单
        </button>
      </div>
    </section>
  );
}
