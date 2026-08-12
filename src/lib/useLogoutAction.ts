'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

interface UseLogoutActionOptions {
  onSuccess?: () => void;
}

export function useLogoutAction(options: UseLogoutActionOptions = {}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function logout() {
    startTransition(async () => {
      try {
        setError('');
        const response = await fetch('/api/auth/logout', {
          method: 'POST',
        });

        if (!response.ok) {
          throw new Error('退出登录失败。');
        }

        options.onSuccess?.();
        router.replace('/login');
        router.refresh();
      } catch (logoutError) {
        setError(logoutError instanceof Error ? logoutError.message : '退出登录失败。');
      }
    });
  }

  return {
    error,
    isPending,
    logout,
  };
}
