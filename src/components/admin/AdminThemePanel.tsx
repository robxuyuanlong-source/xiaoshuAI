'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { APP_THEME_OPTIONS, type AppTheme } from '@/lib/appThemeConfig';

interface AdminThemePanelProps {
  initialTheme: AppTheme;
}

function getOptionPreview(theme: AppTheme) {
  if (theme === 'sage') {
    return {
      accent: 'linear-gradient(135deg, #285c4f 0%, #3f806d 100%)',
      background: 'linear-gradient(180deg, #f6faf7 0%, #e9f1ec 100%)',
      card: '#fbfdfb',
      shell: '#eef5f0',
    };
  }

  if (theme === 'balanced') {
    return {
      accent: 'linear-gradient(135deg, #d78638 0%, #ebb14f 100%)',
      background:
        'radial-gradient(circle at 18% 14%, rgba(241,193,91,0.28), transparent 32%), radial-gradient(circle at 84% 8%, rgba(127,211,183,0.18), transparent 26%), linear-gradient(180deg, #fff8e6 0%, #fff1d4 100%)',
      card: 'rgba(255,252,244,0.86)',
      shell: 'rgba(255,248,230,0.9)',
    };
  }

  if (theme === 'vivid') {
    return {
      accent: 'linear-gradient(135deg, #2d5bff 0%, #7c3aed 54%, #ec4899 100%)',
      background:
        'radial-gradient(circle at 18% 16%, rgba(45,91,255,0.28), transparent 32%), radial-gradient(circle at 84% 10%, rgba(236,72,153,0.2), transparent 26%), linear-gradient(180deg, #f5f8ff 0%, #edf3ff 100%)',
      card: 'rgba(255,255,255,0.68)',
      shell: 'rgba(255,255,255,0.84)',
    };
  }

  return {
    accent: 'linear-gradient(135deg, #141413 0%, #2b2a28 100%)',
    background:
      'radial-gradient(circle at 18% 16%, rgba(150,93,59,0.14), transparent 34%), linear-gradient(180deg, #faf9f5 0%, #f3f0e8 100%)',
    card: '#ffffff',
    shell: 'rgba(255,255,255,0.86)',
  };
}

function getThemeUsageNote(theme: AppTheme) {
  if (theme === 'sage') return '适合成人自学：清爽、安静，并兼顾长时间阅读。';
  if (theme === 'balanced') return '适合全站默认：温暖、轻松，但不会过度低龄化。';
  if (theme === 'classic') return '适合长时间阅读与导学。';
  return '更适合对外展示和提升产品感。';
}

export default function AdminThemePanel({
  initialTheme,
}: AdminThemePanelProps) {
  const router = useRouter();
  const [activeTheme, setActiveTheme] = useState(initialTheme);
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();
  const activeLabel = useMemo(
    () =>
      APP_THEME_OPTIONS.find((option) => option.value === activeTheme)?.label ??
      '经典版',
    [activeTheme],
  );

  function handleActivate(theme: AppTheme) {
    if (theme === activeTheme) {
      return;
    }

    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/admin/app-theme', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ theme }),
        });
        const payload = (await response.json()) as {
          error?: string;
          theme?: AppTheme;
        };

        if (!response.ok || !payload.theme) {
          throw new Error(payload.error || '主题切换失败。');
        }

        setActiveTheme(payload.theme);
        setFeedback(`已切换为 ${APP_THEME_OPTIONS.find((option) => option.value === payload.theme)?.label ?? payload.theme}。`);
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '主题切换失败。');
      }
    });
  }

  return (
    <section className="claude-card rounded-[2rem] p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--claude-accent)]">
            Appearance
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-[var(--claude-text-100)]">
            全站风格切换
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--claude-text-300)]">
            这里切换全站基础视觉层，不改变账号、数据和业务逻辑。比赛演示统一使用成人自学主题，不按年级叠加低龄样式。
          </p>
        </div>
        <span className="claude-accent-pill inline-flex rounded-full px-3 py-1 text-xs">
          当前生效：{activeLabel}
        </span>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        {APP_THEME_OPTIONS.map((option) => {
          const preview = getOptionPreview(option.value);
          const isActive = option.value === activeTheme;

          return (
            <article
              className={[
                'rounded-[1.6rem] border p-4 transition-shadow',
                isActive
                  ? 'border-[color:var(--claude-border-strong)] shadow-[var(--claude-shadow)]'
                  : 'border-[color:var(--claude-border)] bg-[var(--claude-bg-100)]',
              ].join(' ')}
              key={option.value}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                    {option.label}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--claude-text-500)]">
                    {option.description}
                  </p>
                </div>
                {isActive ? (
                  <span className="claude-accent-pill shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold">
                    生效中
                  </span>
                ) : null}
              </div>

              <div
                className="mt-5 overflow-hidden rounded-[1.35rem] border border-white/50 p-4"
                style={{ background: preview.background }}
              >
                <div className="flex h-28 gap-3">
                  <div
                    className="flex-1 rounded-[1rem] border border-white/40 p-3 shadow-[0_18px_40px_rgba(20,20,19,0.08)]"
                    style={{ background: preview.shell }}
                  >
                    <div
                      className="h-2.5 w-20 rounded-full"
                      style={{ background: preview.accent }}
                    />
                    <div className="mt-3 space-y-2">
                      <div
                        className="h-3 rounded-full"
                        style={{ backgroundColor: 'rgba(20, 20, 19, 0.14)' }}
                      />
                      <div
                        className="h-3 w-4/5 rounded-full"
                        style={{ backgroundColor: 'rgba(20, 20, 19, 0.1)' }}
                      />
                    </div>
                  </div>
                  <div className="flex w-24 flex-col gap-3">
                    <div
                      className="flex-1 rounded-[1rem] border border-white/35"
                      style={{ background: preview.card }}
                    />
                    <div
                      className="h-10 rounded-[0.9rem]"
                      style={{ background: preview.accent }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="text-xs leading-5 text-[var(--claude-text-500)]">
                  {getThemeUsageNote(option.value)}
                </p>
                <button
                  className={[
                    isActive ? 'claude-button-secondary' : 'claude-button-primary',
                    'rounded-full px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60',
                  ].join(' ')}
                  disabled={isPending || isActive}
                  onClick={() => handleActivate(option.value)}
                  type="button"
                >
                  {isActive ? '当前已启用' : '切换为此风格'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {feedback ? (
        <p className="mt-4 text-sm text-[var(--claude-text-500)]">{feedback}</p>
      ) : null}
    </section>
  );
}
