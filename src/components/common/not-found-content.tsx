import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { SearchBooksIllustration } from '@/ui/components/illustrations';
import { EmptyState } from '@/ui/components/states';
import { useTranslations } from 'next-intl';

/** Friendly 404 body, the same as the Student App's. */
export function NotFoundContent() {
  const t = useTranslations();
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-xl items-center px-4 py-16">
      <EmptyState
        className="w-full"
        illustration={<SearchBooksIllustration />}
        title={t('notFound.title')}
        description={t('notFound.text')}
        action={
          <Button asChild>
            <Link href="/">{t('shell.goToDashboard')}</Link>
          </Button>
        }
      />
    </div>
  );
}
