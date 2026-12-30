import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { MessagePage } from '@/ui/components/states';
import { useTranslations } from 'next-intl';

/** Friendly 404 body. */
export function NotFoundContent() {
  const t = useTranslations();
  return (
    <MessagePage
      title={t('notFound.title')}
      description={t('notFound.text')}
      action={
        <Button asChild variant="highlight">
          <Link href="/">{t('shell.goToDashboard')}</Link>
        </Button>
      }
    />
  );
}
