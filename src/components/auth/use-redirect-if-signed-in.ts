'use client';

import { useAuth } from '@/api/auth';
import { useRouter } from '@/i18n/navigation';
import { useEffect } from 'react';

/** The login page is pointless when already signed in: go where the tutor was heading. */
export function useRedirectIfSignedIn(returnTo: string): void {
  const { status } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === 'authenticated') router.replace(returnTo);
  }, [status, router, returnTo]);
}
