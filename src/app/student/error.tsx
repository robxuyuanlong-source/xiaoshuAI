'use client';

import AppErrorState from '@/components/AppErrorState';

export default function StudentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AppErrorState
      description="学习数据没有被删除。请重试；如果问题持续，可检查服务健康状态。"
      reset={reset}
      title="学习工作台暂时无法加载"
    />
  );
}
