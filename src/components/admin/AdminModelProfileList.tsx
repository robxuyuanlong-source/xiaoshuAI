'use client';

import type { ModelConfigProfile } from '@/lib/modelConfigShared';
import type { AdminModelProfileDraft } from './AdminModelProfileForm';

interface AdminModelProfileListProps {
  activeProfileId: string | null;
  isPending: boolean;
  onActivate: (profileId: string) => void;
  onDelete: (profileId: string) => void;
  onEdit: (draft: AdminModelProfileDraft) => void;
  profiles: ModelConfigProfile[];
}

function toDraft(profile: ModelConfigProfile): AdminModelProfileDraft {
  return {
    apiKey: '',
    baseUrl: profile.baseUrl ?? '',
    id: profile.id,
    model: profile.model,
    name: profile.name,
    reasoningEffort: profile.reasoningEffort ?? '',
  };
}

export default function AdminModelProfileList({
  activeProfileId,
  isPending,
  onActivate,
  onDelete,
  onEdit,
  profiles,
}: AdminModelProfileListProps) {
  return (
    <section className="claude-card rounded-[2rem] p-6">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--claude-accent)]">
          Saved Profiles
        </p>
        <h3 className="text-xl font-semibold text-[var(--claude-text-100)]">
          已保存配置
        </h3>
      </div>

      <div className="mt-5 space-y-3">
        {profiles.length === 0 ? (
          <div className="rounded-[1.4rem] border border-dashed border-[color:var(--claude-border)] p-5 text-sm leading-6 text-[var(--claude-text-500)]">
            还没有保存任何配置。先在左侧填入名称、模型、Base URL 和 API Key。
          </div>
        ) : null}

        {profiles.map((profile) => {
          const isActive = profile.id === activeProfileId;

          return (
            <article
              className={[
                'rounded-[1.5rem] border p-4',
                isActive
                  ? 'border-[color:var(--claude-border-strong)] bg-[var(--claude-bg-000)] shadow-[var(--claude-shadow)]'
                  : 'border-[color:var(--claude-border)] bg-[var(--claude-bg-100)]',
              ].join(' ')}
              key={profile.id}
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold text-[var(--claude-text-100)]">
                      {profile.name}
                    </p>
                    {isActive ? (
                      <span className="claude-accent-pill rounded-full px-2.5 py-1 text-[11px]">
                        生效中
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-3 space-y-2 text-xs leading-5 text-[var(--claude-text-500)]">
                    <p className="break-all">模型：{profile.model}</p>
                    <p className="break-all">
                      reasoning_effort：{profile.reasoningEffort ?? '未设置'}
                    </p>
                    <p className="break-all">
                      Base URL：{profile.baseUrl ?? '官方默认'}
                    </p>
                    <p className="break-all">API Key：{profile.apiKeyMasked}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    className="claude-button-secondary rounded-full px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isPending}
                    onClick={() => onEdit(toDraft(profile))}
                    type="button"
                  >
                    编辑
                  </button>
                  <button
                    className="claude-button-primary rounded-full px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isPending || isActive}
                    onClick={() => onActivate(profile.id)}
                    type="button"
                  >
                    切换
                  </button>
                  <button
                    className="claude-button-secondary rounded-full px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isPending}
                    onClick={() => onDelete(profile.id)}
                    type="button"
                  >
                    删除
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
