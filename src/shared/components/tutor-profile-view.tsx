import type { TutorPublicProfileDto } from '@/api/profile';
import { StatusMark } from '@/components/common/status-mark';
import { brand } from '@/config/brand';
import { ArrowUpRight, BadgeCheck, Star } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { subjectName } from '../lib/format';
import { QualificationList } from './qualification-list';
import { TutorAvatar } from './tutor-avatar';

/** Rating, courses, lessons and years, worked out from the tutor's published courses. */
function tutorStats(tutor: TutorPublicProfileDto) {
  const ratings = tutor.courses.reduce((sum, course) => sum + course.ratingCount, 0);
  const weighted = tutor.courses.reduce(
    (sum, course) => sum + course.averageRating * course.ratingCount,
    0,
  );
  return {
    ratings,
    average: ratings > 0 ? weighted / ratings : 0,
    courses: tutor.courses.length,
    lessons: tutor.courses.reduce((sum, course) => sum + course.lessonCount, 0),
  };
}

const sectionTitle = 'text-[1.0625rem] leading-snug font-semibold';

/**
 * A tutor's public profile, exactly as students see it (S-CRS-03, T-PRO-04).
 * `courses` is the app's own course list (the cards link differently per app);
 * `share` is the app's share button, if it has one.
 */
export function TutorProfileView({
  tutor,
  courses,
  share,
}: {
  tutor: TutorPublicProfileDto;
  courses: ReactNode;
  share?: ReactNode;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const format = useFormatter();
  const stats = tutorStats(tutor);
  const average = format.number(stats.average, { maximumFractionDigits: 1 });

  const verified = tutor.qualifications.every((item) => item.isVerified);
  const intro = [
    tutor.subjects.map((subject) => subjectName(subject, locale)).join(', ') || null,
    tutor.teachingExperienceYears
      ? t('course.experience', { years: tutor.teachingExperienceYears })
      : null,
  ].filter(Boolean);

  return (
    <div className="mx-auto flex w-full max-w-[1408px] flex-col gap-9 px-4 pt-7 md:px-8 md:pt-9">
      <header className="flex flex-col gap-x-6 gap-y-4 sm:flex-row sm:items-start">
        <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} size="xl" priority />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-4xl">
            {tutor.displayName}
          </h1>
          {intro.length > 0 ? <p className="text-ui">{intro.join('. ')}.</p> : null}
          <ul
            aria-label={t('tutor.stats.label')}
            className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm"
          >
            {tutor.isVerified ? (
              <li className="inline-flex items-center gap-2 font-medium">
                <StatusMark state="done" className="size-[1.125rem]" />
                {t('tutor.verifiedTutor')}
              </li>
            ) : null}
            {stats.ratings > 0 ? (
              <li className="inline-flex items-center gap-1.5">
                <Star aria-hidden="true" className="size-3.5" fill="currentColor" />
                <span className="font-semibold" data-numeric>
                  {average}
                </span>
                <span className="text-text-muted">
                  ({t('course.ratingCount', { count: stats.ratings })})
                </span>
              </li>
            ) : null}
            <li className="text-text-muted">
              {t('tutor.coursesCount', { count: stats.courses })},{' '}
              {t('courseCard.lessons', { count: stats.lessons })}
            </li>
          </ul>
        </div>
        {share ? <div className="shrink-0">{share}</div> : null}
      </header>

      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
        <div className="flex min-w-0 flex-col gap-10">
          {tutor.bio ? (
            <section aria-labelledby="tutor-about" className="flex flex-col gap-3">
              <h2 id="tutor-about" className={sectionTitle}>
                {t('tutor.about', { name: tutor.displayName })}
              </h2>
              <p className="max-w-[68ch] whitespace-pre-line">{tutor.bio}</p>
            </section>
          ) : null}
          {tutor.teachingExperience ? (
            <section aria-labelledby="tutor-experience" className="flex flex-col gap-3">
              <h2 id="tutor-experience" className={sectionTitle}>
                {t('tutor.experienceTitle')}
              </h2>
              <p className="max-w-[68ch] text-ui whitespace-pre-line">{tutor.teachingExperience}</p>
            </section>
          ) : null}
          <section aria-labelledby="tutor-courses" className="flex flex-col gap-4">
            <h2 id="tutor-courses" className={sectionTitle}>
              {t('nav.courses')}
            </h2>
            {tutor.courses.length > 0 ? (
              courses
            ) : (
              <p className="text-ui text-text-muted">{t('tutor.noCourses')}</p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-9">
          {tutor.qualifications.length > 0 ? (
            <section aria-labelledby="tutor-qualifications" className="flex flex-col">
              <h2 id="tutor-qualifications" className={sectionTitle}>
                {t('tutor.qualificationsTitle')}
              </h2>
              {verified ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-text-muted">
                  <BadgeCheck aria-hidden="true" className="size-4 text-text" />
                  {t('tutor.verifiedQualification', { app: brand.name })}
                </p>
              ) : null}
              <div className="mt-3">
                <QualificationList qualifications={tutor.qualifications} />
              </div>
            </section>
          ) : null}
          {tutor.achievements.length > 0 ? (
            <section aria-labelledby="tutor-achievements" className="flex flex-col gap-3">
              <h2 id="tutor-achievements" className={sectionTitle}>
                {t('tutor.achievementsTitle')}
              </h2>
              <ul className="flex flex-col gap-3">
                {tutor.achievements.map((item) => (
                  <li key={item.id}>
                    <p className="text-ui">
                      {[item.title, item.achievedYear].filter(Boolean).join(', ')}
                    </p>
                    {item.description ? (
                      <p className="text-sm text-text-muted">{item.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {tutor.socialLinks.length > 0 ? (
            <section aria-labelledby="tutor-links" className="flex flex-col gap-1">
              <h2 id="tutor-links" className={sectionTitle}>
                {t('tutor.linksTitle')}
              </h2>
              <ul>
                {tutor.socialLinks.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4 hover:no-underline"
                    >
                      {t(`tutor.social.${link.platform}`)}
                      <ArrowUpRight aria-hidden="true" className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
