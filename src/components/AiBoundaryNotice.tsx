import Link from 'next/link';
import {
  getAiUsageBoundaryCopy,
  type AiUsageBoundaryScene,
} from '@/lib/aiUsageBoundary';

interface AiBoundaryNoticeProps {
  className?: string;
  scene: AiUsageBoundaryScene;
  withPrivacyLink?: boolean;
}

/**
 * 在产生 AI 结论的界面上就地说明使用边界，而不是只写在隐私页里。
 * 供测评弹窗、学习报告和计划面板复用，保持同一套措辞。
 */
export default function AiBoundaryNotice({
  className = '',
  scene,
  withPrivacyLink = true,
}: AiBoundaryNoticeProps) {
  return (
    <p
      className={[
        'rounded-lg border border-[color:var(--claude-border)] bg-[var(--claude-bg-100)] p-3 text-xs leading-5 text-[var(--claude-text-500)]',
        className,
      ]
        .join(' ')
        .trim()}
    >
      <span className="font-semibold text-[var(--claude-text-300)]">使用边界：</span>
      {getAiUsageBoundaryCopy(scene)}
      {withPrivacyLink ? (
        <Link className="ml-1 underline" href="/privacy">
          查看隐私与 AI 使用说明
        </Link>
      ) : null}
    </p>
  );
}
