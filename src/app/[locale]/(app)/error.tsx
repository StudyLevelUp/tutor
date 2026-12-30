'use client';

import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { MessagePage } from '@/ui/components/states';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

/** Unexpected error while rendering a page: offer a retry and a way home. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert">
      <MessagePage
        title={t('errorPage.title')}
        description={t('errorPage.text')}
        action={
          <>
            <Button variant="highlight" onClick={retry}>
              {t('common.retry')}
            </Button>
            <Button asChild variant="outline">
              <Link href="/">{t('shell.goToDashboard')}</Link>
            </Button>
          </>
        }
      />
    </div>
  );
}
