'use client';

import { useMemo, useState, useTransition } from 'react';
import type {
  GeneratedLicenseCard,
  LicenseAdminSummary,
  LicenseFeature,
} from '@/lib/licenseTypes';
import AdminLicenseForms from './AdminLicenseForms';
import AdminLicenseLists from './AdminLicenseLists';

type AdminLicensePanelProps = { initialSummary: LicenseAdminSummary };

function formatDate(value: number | null) {
  if (!value) {
    return '未设置';
  }

  return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(value);
}

function readErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }

    if (typeof record.error === 'string' && record.error.trim()) {
      return record.error;
    }
  }

  return fallback;
}

function downloadCsv(cards: GeneratedLicenseCard[]) {
  const rows = [
    ['卡号', '套餐', '生成时间', '备注'],
    ...cards.map((card) => [card.code, card.planName, formatDate(card.createdAt), card.note ?? '']),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `license-cards-${Date.now()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminLicensePanel({ initialSummary }: AdminLicensePanelProps) {
  const [summary, setSummary] = useState(initialSummary);
  const [planName, setPlanName] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [dailyChatLimit, setDailyChatLimit] = useState('200');
  const [features, setFeatures] = useState<Record<LicenseFeature, boolean>>({
    assessment_generate: true,
    chat: true,
    plan_generate: true,
    studio: true,
  });
  const [selectedPlanId, setSelectedPlanId] = useState(
    initialSummary.plans.find((plan) => plan.isActive)?.id ?? '',
  );
  const [cardCount, setCardCount] = useState('10');
  const [maxRedemptions, setMaxRedemptions] = useState('1');
  const [batchNote, setBatchNote] = useState('');
  const [generatedCards, setGeneratedCards] = useState<GeneratedLicenseCard[]>([]);
  const [feedback, setFeedback] = useState('');
  const [isPending, startTransition] = useTransition();

  const activePlans = useMemo(
    () => summary.plans.filter((plan) => plan.isActive),
    [summary.plans],
  );

  async function refreshSummary() {
    const response = await fetch('/api/admin/licenses');
    const payload = (await response.json()) as LicenseAdminSummary;
    if (response.ok) {
      setSummary(payload);
      setSelectedPlanId((current) => current || payload.plans[0]?.id || '');
    }
  }

  function handleCreatePlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/admin/licenses/plans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dailyChatLimit,
            durationDays,
            features,
            name: planName,
          }),
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(readErrorMessage(payload, '创建套餐失败。'));
        }

        setPlanName('');
        setFeedback('套餐已创建。');
        await refreshSummary();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '创建套餐失败。');
      }
    });
  }

  function handleGenerateCards(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        setFeedback('');
        const response = await fetch('/api/admin/licenses/cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            count: cardCount,
            maxRedemptions,
            note: batchNote,
            planId: selectedPlanId,
          }),
        });
        const payload = (await response.json()) as {
          cards?: GeneratedLicenseCard[];
        };
        if (!response.ok || !payload.cards) {
          throw new Error(readErrorMessage(payload, '生成授权卡失败。'));
        }

        setGeneratedCards(payload.cards);
        setFeedback(`已生成 ${payload.cards.length} 张授权卡，请立即下载保存。`);
        await refreshSummary();
      } catch (error) {
        setFeedback(error instanceof Error ? error.message : '生成授权卡失败。');
      }
    });
  }

  function handleRevoke(cardId: string) {
    startTransition(async () => {
      const response = await fetch(`/api/admin/licenses/cards/${cardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'revoked' }),
      });
      if (response.ok) {
        setFeedback('授权卡已禁用。');
        await refreshSummary();
      } else {
        setFeedback('禁用授权卡失败。');
      }
    });
  }

  function handleSetPlanActive(planId: string, isActive: boolean) {
    startTransition(async () => {
      const response = await fetch(
        `/api/admin/licenses/plans/${encodeURIComponent(planId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive }),
        },
      );
      const payload = await response.json().catch(() => ({}));
      if (response.ok) {
        setFeedback(isActive ? '套餐已重新启用。' : '套餐已停用。');
        await refreshSummary();
      } else {
        setFeedback(readErrorMessage(payload, '更新套餐失败。'));
      }
    });
  }

  function handleDeletePlan(planId: string) {
    if (!window.confirm('确认删除这个套餐？已使用过的套餐会被系统拒绝删除。')) {
      return;
    }

    startTransition(async () => {
      const response = await fetch(
        `/api/admin/licenses/plans/${encodeURIComponent(planId)}`,
        { method: 'DELETE' },
      );
      const payload = await response.json().catch(() => ({}));
      if (response.ok) {
        setFeedback('套餐已删除。');
        await refreshSummary();
      } else {
        setFeedback(readErrorMessage(payload, '删除套餐失败。'));
      }
    });
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <p className="claude-soft-card rounded-2xl px-4 py-3 text-sm text-[var(--claude-text-500)]">
          {feedback}
        </p>
      ) : null}

      <AdminLicenseForms
        activePlans={activePlans}
        batchNote={batchNote}
        cardCount={cardCount}
        dailyChatLimit={dailyChatLimit}
        durationDays={durationDays}
        features={features}
        isPending={isPending}
        maxRedemptions={maxRedemptions}
        onBatchNoteChange={setBatchNote}
        onCardCountChange={setCardCount}
        onDailyChatLimitChange={setDailyChatLimit}
        onDurationDaysChange={setDurationDays}
        onFeatureChange={(feature, value) =>
          setFeatures((current) => ({ ...current, [feature]: value }))
        }
        onGenerateCards={handleGenerateCards}
        onMaxRedemptionsChange={setMaxRedemptions}
        onPlanNameChange={setPlanName}
        onSelectedPlanIdChange={setSelectedPlanId}
        onSubmitPlan={handleCreatePlan}
        planName={planName}
        selectedPlanId={selectedPlanId}
      />

      {generatedCards.length > 0 ? (
        <section className="claude-soft-card rounded-[2rem] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
              本次生成的完整卡号
            </h2>
            <button
              className="claude-button-secondary rounded-full px-4 py-2 text-sm"
              onClick={() => downloadCsv(generatedCards)}
              type="button"
            >
              下载 CSV
            </button>
          </div>
          <textarea
            className="mt-4 min-h-36 w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] p-4 font-mono text-sm outline-none"
            readOnly
            value={generatedCards.map((card) => card.code).join('\n')}
          />
        </section>
      ) : null}

      <AdminLicenseLists
        onDeletePlan={handleDeletePlan}
        onRevokeCard={handleRevoke}
        onSetPlanActive={handleSetPlanActive}
        summary={summary}
      />
    </div>
  );
}
