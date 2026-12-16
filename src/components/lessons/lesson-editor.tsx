'use client';

import { useSyllabus } from '@/api/catalog';
import { ApiError } from '@/api/core';
import { findLesson, useCurriculum } from '@/api/curriculum';
import { type TutorLessonDto, useLesson } from '@/api/lessons';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { NotFoundContent } from '@/components/common/not-found-content';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { EditNotice } from '@/components/curriculum/edit-notice';
import {
  FreePreviewBadge,
  VideoBadge,
  VisibilityBadge,
} from '@/components/curriculum/lesson-badges';
import { routes } from '@/lib/routes';
import { ChaptersSection } from './chapters-section';
import { FilesSection } from './files-section';
import { LessonDetails } from './lesson-details';
import { LessonVideo } from './lesson-video';
import { PpqSection } from './ppq-section';

const JUMPS = [
  { id: 'lesson-details-title', key: 'details' },
  { id: 'lesson-video-title', key: 'video' },
  { id: 'lesson-chapters-title', key: 'chapters' },
  { id: 'lesson-ppq-title', key: 'ppq' },
  { id: 'lesson-files-title', key: 'files' },
] as const;

function Editor({
  lesson,
  place,
}: {
  lesson: TutorLessonDto;
  place: { unitNumber: number; unitTitle: string; subunitTitle: string };
}) {
  const t = useTranslations('lessonEditor');
  const course = useEditedCourse();
  const syllabus = useSyllabus(course.subject.id);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tags = syllabus.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link
          href={routes.curriculum(course.id)}
          className="inline-flex min-h-11 items-center gap-1 self-start text-text-muted underline-offset-4 hover:text-text hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('back')}
        </Link>
        <p className="text-sm text-text-muted">
          {t('place', {
            number: place.unitNumber,
            unit: place.unitTitle,
            subunit: place.subunitTitle,
          })}
        </p>
        <h2 className="text-xl font-semibold md:text-2xl">{lesson.title}</h2>
        <div className="flex flex-wrap gap-1.5">
          <VisibilityBadge visibility={lesson.visibility} />
          <VideoBadge status={lesson.video?.status ?? null} />
          {lesson.isFreePreview ? <FreePreviewBadge /> : null}
        </div>
      </div>
      <nav aria-label={t('jumpLabel')} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex min-w-max gap-2">
          {JUMPS.map((jump) => (
            <li key={jump.id}>
              <a
                href={`#${jump.id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-text-muted hover:bg-surface-muted hover:text-text"
              >
                {t(`jump.${jump.key}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <EditNotice />
      <LessonDetails key={`${lesson.id}-${lesson.title}-${lesson.visibility}`} lesson={lesson} />
      <LessonVideo lesson={lesson} videoRef={videoRef} />
      <ChaptersSection lesson={lesson} syllabus={tags} videoRef={videoRef} />
      <PpqSection lesson={lesson} syllabus={tags} />
      <FilesSection lesson={lesson} />
    </div>
  );
}

/** T-STR-03, 05..07, T-VID-01..07, T-PPQ-01..04: one lesson of the edited course. */
export function LessonEditor({ lessonId }: { lessonId: string }) {
  const t = useTranslations('lessonEditor');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const curriculum = useCurriculum(course.id);
  const lesson = useLesson(lessonId);

  if (!/^\d+$/.test(lessonId)) return <NotFoundContent />;
  if (lesson.isError && lesson.error instanceof ApiError && lesson.error.status === 404) {
    return <NotFoundContent />;
  }
  if (lesson.isPending || curriculum.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-72 rounded-card" />
        <Skeleton className="h-48 rounded-card" />
      </div>
    );
  }
  if (lesson.isError || curriculum.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={
          <Button
            onClick={() => {
              void lesson.refetch();
              void curriculum.refetch();
            }}
          >
            {tc('retry')}
          </Button>
        }
      />
    );
  }
  // A lesson of another course (or just deleted) is not found here.
  const place = findLesson(curriculum.data, lessonId);
  if (!place) return <NotFoundContent />;
  return (
    <Editor
      lesson={lesson.data}
      place={{
        unitNumber: place.unitNumber,
        unitTitle: place.unit.title,
        subunitTitle: place.subunit.title,
      }}
    />
  );
}
