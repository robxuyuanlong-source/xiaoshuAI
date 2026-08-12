import { connection } from 'next/server';
import {
  getModelReadinessNotice,
  resolveModelReadinessState,
} from '@/lib/modelReadiness';
import { readOpenAIClientConfig } from '@/lib/modelConfig';

/**
 * 全局模型可用性横幅。挂在根布局上，未配置 Key 或处于离线演示模式时才出现。
 *
 * 这里必须 await connection()：模型配置来自运行时环境与管理端设置，
 * 如果被静态预渲染，构建时的状态会被固定下来，配置好 Key 之后横幅也不会消失。
 */
export default async function ModelReadinessBanner() {
  await connection();

  const notice = getModelReadinessNotice(
    resolveModelReadinessState({
      demoMode: process.env.DEMO_MODE === 'true',
      hasApiKey: Boolean(readOpenAIClientConfig().apiKey),
    }),
  );

  if (!notice) {
    return null;
  }

  const isWarning = notice.severity === 'warning';

  return (
    <aside
      className={[
        'border-b px-4 py-3 sm:px-6 lg:px-8',
        isWarning
          ? 'border-[color:var(--claude-danger)] bg-[var(--claude-danger-soft)]'
          : 'border-[color:var(--claude-border)] bg-[var(--claude-bg-100)]',
      ].join(' ')}
      role="status"
    >
      <div className="mx-auto max-w-6xl">
        <p
          className={[
            'text-sm font-semibold',
            isWarning ? 'text-[var(--claude-danger)]' : 'text-[var(--claude-text-100)]',
          ].join(' ')}
        >
          {notice.title}
        </p>
        <p className="mt-1 text-xs leading-5 text-[var(--claude-text-500)]">{notice.detail}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-5 text-[var(--claude-text-500)]">
          {notice.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
