import type { TutorPublicProfileDto } from '@/api/profile';
import { Badge } from '@/ui/components/badge';
import { Award, BadgeCheck, ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { subjectName } from '../lib/format';
import { QualificationList } from './qualification-list';
import { TutorAvatar } from './tutor-avatar';

/**
 * A tutor's public profile, exactly as students see it (S-CRS-03, T-PRO-04).
 * The Student App renders it on the tutor page; the Tutor App in the preview.
 * `courses` is the app's own course list (the cards link differently per app).
 */
export function TutorProfileView({
  tutor,
  courses,
}: {
  tutor: TutorPublicProfileDto;
  courses: ReactNode;
}) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-6 md:py-8">
      <header className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-soft sm:flex-row sm:items-center md:p-6">
        <TutorAvatar name={tutor.displayName} photoUrl={tutor.photoUrl} size="lg" priority />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold md:text-3xl">{tutor.displayName}</h1>
          <div className="flex flex-wrap gap-2">
            {tutor.isVerified ? (
              <Badge tone="success">
                <BadgeCheck aria-hidden="true" className="size-4" />
                {t('common.verified')}
              </Badge>
            ) : null}
            {tutor.subjects.map((subject) => (
              <Badge key={subject.id} tone="primary">
                {subjectName(subject, locale)}
              </Badge>
            ))}
          </div>
          {tutor.teachingExperienceYears ? (
            <p className="text-text-muted">
              {t('course.experience', { years: tutor.teachingExperienceYears })}
            </p>
          ) : null}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-8">
          {tutor.bio ? <p className="text-lg whitespace-pre-line">{tutor.bio}</p> : null}
          {tutor.teachingExperience ? (
            <section aria-labelledby="tutor-experience" className="flex flex-col gap-2">
              <h2 id="tutor-experience" className="text-xl font-semibold">
                {t('tutor.experienceTitle')}
              </h2>
              <p className="whitespace-pre-line">{tutor.teachingExperience}</p>
            </section>
          ) : null}
          <section aria-labelledby="tutor-courses" className="flex flex-col gap-4">
            <h2 id="tutor-courses" className="text-xl font-semibold">
              {t('tutor.coursesTitle', { name: tutor.displayName })}
            </h2>
            {tutor.courses.length > 0 ? (
              courses
            ) : (
              <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">
                {t('tutor.noCourses')}
              </p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          {tutor.qualifications.length > 0 ? (
            <section
              aria-labelledby="tutor-qualifications"
              className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
            >
              <h2 id="tutor-qualifications" className="text-lg font-semibold">
                {t('course.qualificationsTitle')}
              </h2>
              <QualificationList qualifications={tutor.qualifications} />
            </section>
          ) : null}
          {tutor.achievements.length > 0 ? (
            <section
              aria-labelledby="tutor-achievements"
              className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
            >
              <h2 id="tutor-achievements" className="text-lg font-semibold">
                {t('tutor.achievementsTitle')}
              </h2>
              <ul className="flex flex-col gap-3">
                {tutor.achievements.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <Award aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
                    <div>
                      <p className="font-medium">
                        {item.title}
                        {item.achievedYear ? ` (${String(item.achievedYear)})` : ''}
                      </p>
                      {item.description ? (
                        <p className="text-sm text-text-muted">{item.description}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {tutor.socialLinks.length > 0 ? (
            <section
              aria-labelledby="tutor-links"
              className="flex flex-col gap-2 rounded-card border border-border bg-surface p-5"
            >
              <h2 id="tutor-links" className="text-lg font-semibold">
                {t('tutor.linksTitle')}
              </h2>
              <ul className="flex flex-col">
                {tutor.socialLinks.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex min-h-11 items-center gap-2 text-text underline underline-offset-4 hover:no-underline"
                    >
                      <ExternalLink aria-hidden="true" className="size-4" />
                      {t(`tutor.social.${link.platform}`)}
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
