'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTutorCourse } from '@/api/courses';
import { useLesson } from '@/api/lessons';
import { useQuiz } from '@/api/quizzes';
import { routes } from '@/lib/routes';

interface Crumb {
  label: string;
  href?: string;
}

/** The course title for a crumb, from the editor's own (cached) query. */
function useCourseTitle(courseId: string | null): string | null {
  const course = useTutorCourse(courseId);
  return course.data?.title ?? null;
}

/** "Courses › Physics › Details", worked out from the path (§7.3 top bar). */
export function Breadcrumbs({ className }: { className?: string }) {
  const t = useTranslations('shell');
  const pathname = usePathname();
  const parts = pathname.split('/').filter(Boolean);
  const courseId = parts[0] === 'courses' && parts[1] && /^\d+$/.test(parts[1]) ? parts[1] : null;
  const courseTitle = useCourseTitle(courseId);
  const lessonId = courseId && parts[2] === 'lessons' && parts[3] ? parts[3] : null;
  const lessonTitle = useLesson(lessonId).data?.title ?? null;
  const quizId = courseId && parts[2] === 'quizzes' && parts[3] ? parts[3] : '';
  const quizTitle = useQuiz(quizId).data?.title ?? null;

  const crumbs: Crumb[] = [];
  switch (parts[0]) {
    case undefined:
      crumbs.push({ label: t('nav.dashboard') });
      break;
    case 'courses':
      crumbs.push({ label: t('nav.courses'), href: routes.courses });
      if (parts[1] === 'new') crumbs.push({ label: t('crumbs.newCourse') });
      else if (courseId) {
        crumbs.push({ label: courseTitle ?? '…', href: routes.course(courseId) });
        const section = parts[2];
        if (section === 'quizzes' && parts[3]) {
          crumbs.push({ label: t('crumbs.quizzes'), href: routes.quizzes(courseId) });
          crumbs.push({ label: quizTitle ?? '…' });
        } else if (
          section === 'curriculum' ||
          section === 'quizzes' ||
          section === 'publish' ||
          section === 'insights' ||
          section === 'reviews' ||
          section === 'reports'
        ) {
          crumbs.push({ label: t(`crumbs.${section}`) });
        } else if (section === 'lessons') {
          crumbs.push({ label: t('crumbs.curriculum'), href: routes.curriculum(courseId) });
          crumbs.push({ label: lessonTitle ?? '…' });
        }
      }
      break;
    case 'profile':
      crumbs.push({ label: t('nav.profile'), href: routes.profile });
      if (parts[1] === 'preview') crumbs.push({ label: t('crumbs.preview') });
      break;
    case 'qualifications':
    case 'settings':
      crumbs.push({ label: t(`nav.${parts[0]}`) });
      break;
    default:
      break;
  }
  if (crumbs.length === 0) return <div className={className} />;
  // The last crumb is the current page: plain text, not a link.
  const last = crumbs.length - 1;

  return (
    <nav aria-label={t('breadcrumb')} className={cn('overflow-hidden', className)}>
      <ol className="flex min-w-0 items-center gap-1 text-sm md:text-ui">
        {crumbs.map((crumb, index) => (
          <li key={`${String(index)}-${crumb.label}`} className="flex min-w-0 items-center gap-1">
            {index > 0 ? (
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
            ) : null}
            {crumb.href && index !== last ? (
              <Link
                href={crumb.href}
                className={cn(
                  'truncate text-text-muted underline-offset-4 hover:text-text hover:underline',
                  // On phones only the current page and its parent fit.
                  index < last - 1 && 'hidden sm:inline',
                )}
              >
                {crumb.label}
              </Link>
            ) : (
              <span
                aria-current={index === last ? 'page' : undefined}
                className="truncate font-semibold"
              >
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
