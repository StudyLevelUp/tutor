'use client';

import { useAuth } from '@/api/auth';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Spinner } from '@/ui/components/spinner';
import { useTranslations } from 'next-intl';
import { useEffect, type ReactNode } from 'react';
import { loginHref } from '../lib/return-to';
import { signedOutOnPurpose } from '../lib/signed-out-on-purpose';

/**
 * Guards a signed-in area (§8.1). The access token lives in memory, so the
 * server cannot check it: this waits for the session restore, then either
 * renders the page or sends the visitor to log in and come back.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('auth');

  useEffect(() => {
    if (status === 'anonymous' && !signedOutOnPurpose()) {
      router.replace(loginHref(`${pathname}${window.location.search}`));
    }
  }, [status, router, pathname]);

  if (status !== 'authenticated') {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-24 text-text-muted">
        <Spinner className="size-8 text-primary" />
        {t('checking')}
      </div>
    );
  }
  return children;
}
