'use client';

import AppErrorState from '@/components/AppErrorState';

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <AppErrorState reset={reset} />;
}
