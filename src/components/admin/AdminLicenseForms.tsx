'use client';

import type { ReactNode } from 'react';
import {
  LICENSE_FEATURE_LABELS,
  LICENSE_FEATURES,
  type LicenseFeature,
  type LicensePlan,
} from '@/lib/licenseTypes';

interface AdminLicenseFormsProps {
  activePlans: LicensePlan[];
  batchNote: string;
  cardCount: string;
  dailyChatLimit: string;
  durationDays: string;
  features: Record<LicenseFeature, boolean>;
  isPending: boolean;
  maxRedemptions: string;
  onBatchNoteChange: (value: string) => void;
  onCardCountChange: (value: string) => void;
  onDailyChatLimitChange: (value: string) => void;
  onDurationDaysChange: (value: string) => void;
  onFeatureChange: (feature: LicenseFeature, value: boolean) => void;
  onGenerateCards: (event: React.FormEvent<HTMLFormElement>) => void;
  onMaxRedemptionsChange: (value: string) => void;
  onPlanNameChange: (value: string) => void;
  onSelectedPlanIdChange: (value: string) => void;
  onSubmitPlan: (event: React.FormEvent<HTMLFormElement>) => void;
  planName: string;
  selectedPlanId: string;
}

function FormField({
  children,
  helper,
  label,
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-semibold text-[var(--claude-text-100)]">
        {label}
      </span>
      {children}
      {helper ? (
        <span className="block text-xs leading-5 text-[var(--claude-text-500)]">
          {helper}
        </span>
      ) : null}
    </label>
  );
}

const INPUT_CLASS =
  'w-full rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-000)] px-4 py-3 outline-none';

export default function AdminLicenseForms({
  activePlans,
  batchNote,
  cardCount,
  dailyChatLimit,
  durationDays,
  features,
  isPending,
  maxRedemptions,
  onBatchNoteChange,
  onCardCountChange,
  onDailyChatLimitChange,
  onDurationDaysChange,
  onFeatureChange,
  onGenerateCards,
  onMaxRedemptionsChange,
  onPlanNameChange,
  onSelectedPlanIdChange,
  onSubmitPlan,
  planName,
  selectedPlanId,
}: AdminLicenseFormsProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="claude-card rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
          创建套餐
        </h2>
        <form className="mt-5 space-y-4" onSubmit={onSubmitPlan}>
          <FormField
            helper="给管理员看的套餐名，例如月卡、年卡、学校月卡。"
            label="套餐名称"
          >
            <input
              className={INPUT_CLASS}
              onChange={(event) => onPlanNameChange(event.target.value)}
              placeholder="例如：学校月卡"
              value={planName}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField helper="30 表示兑换后开通 30 天。" label="有效天数">
              <input
                className={INPUT_CLASS}
                onChange={(event) => onDurationDaysChange(event.target.value)}
                placeholder="例如：30"
                type="number"
                value={durationDays}
              />
            </FormField>
            <FormField helper="200 表示每天最多 200 次 AI 答疑。" label="每日 AI 答疑次数">
              <input
                className={INPUT_CLASS}
                onChange={(event) => onDailyChatLimitChange(event.target.value)}
                placeholder="例如：200"
                type="number"
                value={dailyChatLimit}
              />
            </FormField>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[var(--claude-text-100)]">
              套餐包含的权益
            </legend>
            <p className="text-xs leading-5 text-[var(--claude-text-500)]">
              勾选后，用户兑换该套餐会开通对应功能。
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {LICENSE_FEATURES.map((feature) => (
                <label
                  className="flex items-center gap-2 rounded-2xl border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] px-4 py-3 text-sm"
                  key={feature}
                >
                  <input
                    checked={features[feature]}
                    onChange={(event) => onFeatureChange(feature, event.target.checked)}
                    type="checkbox"
                  />
                  {LICENSE_FEATURE_LABELS[feature]}
                </label>
              ))}
            </div>
          </fieldset>

          <button
            className="claude-button-primary rounded-2xl px-5 py-3 text-sm"
            disabled={isPending}
            type="submit"
          >
            保存套餐
          </button>
        </form>
      </section>

      <section className="claude-card rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold text-[var(--claude-text-100)]">
          批量生成授权卡
        </h2>
        <form className="mt-5 space-y-4" onSubmit={onGenerateCards}>
          <FormField helper="选择用户兑换后要开通的套餐。" label="授权套餐">
            <select
              className={INPUT_CLASS}
              onChange={(event) => onSelectedPlanIdChange(event.target.value)}
              value={selectedPlanId}
            >
              {activePlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} / {plan.durationDays} 天
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField helper="10 表示本次生成 10 个不同卡密。" label="生成张数">
              <input
                className={INPUT_CLASS}
                onChange={(event) => onCardCountChange(event.target.value)}
                placeholder="例如：10"
                type="number"
                value={cardCount}
              />
            </FormField>
            <FormField helper="1 是单人卡；班级/学校卡可填多人。" label="每张卡可兑换人数">
              <input
                className={INPUT_CLASS}
                onChange={(event) => onMaxRedemptionsChange(event.target.value)}
                placeholder="例如：1"
                type="number"
                value={maxRedemptions}
              />
            </FormField>
          </div>

          <FormField helper="只用于后台记录和导出的 CSV。" label="批次备注">
            <input
              className={INPUT_CLASS}
              onChange={(event) => onBatchNoteChange(event.target.value)}
              placeholder="例如：第一批线下售卡"
              value={batchNote}
            />
          </FormField>

          <button
            className="claude-button-primary rounded-2xl px-5 py-3 text-sm"
            disabled={isPending || !selectedPlanId}
            type="submit"
          >
            生成卡密
          </button>
        </form>
      </section>
    </div>
  );
}
