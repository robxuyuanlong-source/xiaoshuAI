'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  LICENSE_FEATURE_LABELS,
  formatLicenseFeatureLabels,
  listEnabledLicenseFeatures,
  type UserEntitlement,
} from '@/lib/licenseTypes';

interface StudentLicenseActivationPanelProps {
  initialEntitlement: UserEntitlement | null;
  requestedFeature?: string | null;
}

function formatDate(value: number) {
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
  }).format(value);
}

function getRequestedFeatureMessage(feature: string | null | undefined) {
  if (feature === 'studio') {
    return 'AI 工作台需要会员权益。输入授权码后即可进入 Studio。';
  }

  return '如果免费额度已用完，可以在这里输入授权码继续学习。';
}

function readErrorMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== 'object') {
    return fallback;
  }

  const record = payload as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message.trim()) {
    return record.message;
  }

  if (typeof record.error === 'string' && record.error.trim()) {
    return record.error;
  }

  return fallback;
}

export default function StudentLicenseActivationPanel({
  initialEntitlement,
  requestedFeature,
}: StudentLicenseActivationPanelProps) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [entitlement, setEntitlement] = useState(initialEntitlement);
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();
  const activeFeatures = entitlement
    ? listEnabledLicenseFeatures(entitlement.features)
    : [];

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/license/redeem', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ code }),
        });
        const payload = (await response.json()) as {
          entitlement?: UserEntitlement;
          message?: string;
        };

        if (!response.ok || !payload.entitlement) {
          throw new Error(readErrorMessage(payload, '授权码兑换失败。'));
        }

        setEntitlement(payload.entitlement);
        setCode('');
        setFeedback(payload.message || '授权码兑换成功。');
        router.refresh();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '授权码兑换失败。');
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="claude-card rounded-[2rem] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--claude-accent)]">
          Activate
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-[var(--claude-text-100)]">
          会员权益开通
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--claude-text-500)]">
          {getRequestedFeatureMessage(requestedFeature)}
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-2 block text-sm font-medium text-[var(--claude-text-300)]"
              htmlFor="license-code"
            >
              授权码
            </label>
            <input
              autoComplete="one-time-code"
              className="w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 font-mono tracking-[0.08em] outline-none"
              id="license-code"
              onChange={(event) => setCode(event.target.value)}
              placeholder="LS-2026-A8KQ-9M2P-X7RD"
              value={code}
            />
          </div>
          {feedback ? (
            <p className="rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3 text-sm leading-6 text-[var(--claude-text-500)]">
              {feedback}
            </p>
          ) : null}
          <button
            className="claude-button-primary rounded-2xl px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isPending || !code.trim()}
            type="submit"
          >
            {isPending ? '正在兑换...' : '兑换并开通'}
          </button>
        </form>
      </section>

      <section className="claude-soft-card rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
          当前权益
        </h2>
        {entitlement ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-[1.3rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4">
              <p className="text-sm font-semibold text-[var(--claude-text-100)]">
                {entitlement.planName}
              </p>
              <p className="mt-2 text-sm text-[var(--claude-text-500)]">
                有效期至 {formatDate(entitlement.expiresAt)}
              </p>
              <p className="mt-2 text-sm text-[var(--claude-text-500)]">
                已开通：{formatLicenseFeatureLabels(entitlement.features)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeFeatures.map((feature) => (
                <span
                  className="claude-accent-pill rounded-full px-3 py-1 text-xs font-semibold"
                  key={feature}
                >
                  {LICENSE_FEATURE_LABELS[feature]}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                className="claude-button-secondary rounded-full px-4 py-2 text-sm"
                href="/student"
              >
                返回学习首页
              </Link>
              {entitlement.features.studio ? (
                <Link
                  className="claude-button-primary rounded-full px-4 py-2 text-sm"
                  href="/studio"
                >
                  进入 AI 工作台
                </Link>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="mt-5 rounded-[1.3rem] border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 text-sm leading-6 text-[var(--claude-text-500)]">
            当前没有可用会员权益。免费账号仍可使用少量 AI 答疑和一次学习计划/测评体验。
          </p>
        )}
      </section>
    </div>
  );
}
