'use client';

import { ApiProvider } from '@/api/core';
import { loginHref } from '@/shared/lib/return-to';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Toaster, toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { env } from '@/env';

/** Client-side providers: API client + session + TanStack Query, and toasts. */
export function Providers({ children }: { children: ReactNode }) {
  const t = useTranslations('errors');
  const tc = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // The session could not be refreshed (expired, revoked, logged out
  // elsewhere): explain, then log in again and come back here.
  const onSessionLost = useCallback(() => {
    toast.error(t('sessionExpired'));
    router.replace(loginHref(`${pathnameRef.current}${window.location.search}`));
  }, [router, t]);

  return (
    <ApiProvider apiUrl={env.NEXT_PUBLIC_API_URL} app="tutor" onSessionLost={onSessionLost}>
      {children}
      <Toaster closeLabel={tc('close')} />
    </ApiProvider>
  );
}
