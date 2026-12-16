'use client';

import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ErrorState } from '@/ui/components/states';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

/** Unexpected error while rendering a page: offer a retry and a way home. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-xl items-center px-4 py-16">
      <ErrorState
        className="w-full"
        title={t('errorPage.title')}
        description={t('errorPage.text')}
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={retry}>{t('common.retry')}</Button>
            <Button asChild variant="outline">
              <Link href="/">{t('shell.goToDashboard')}</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
