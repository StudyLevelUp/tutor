'use client';

import { useChapters } from '@/api/chapters';
import { useSyllabus } from '@/api/catalog';
import { ApiError } from '@/api/core';
import { type CurriculumDto, findLesson, useCurriculum } from '@/api/curriculum';
import { type TutorLessonDto, useLesson } from '@/api/lessons';
import { usePastPaperQuestions } from '@/api/past-papers';
import { cn } from '@/ui/lib/utils';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { NotFoundContent } from '@/components/common/not-found-content';
import { AsideGroup, FocusFrame } from '@/components/common/focus-frame';
import {
  StatusNotice,
  useEditedCourse,
  useEditRules,
} from '@/components/courses/editor/course-frame';
import { EditNotice } from '@/components/curriculum/edit-notice';
import { routes } from '@/lib/routes';
import { ChaptersSection } from './chapters-section';
import { FilesSection } from './files-section';
import { LESSON_FORM_ID, LessonSettings, LessonText, useLessonForm } from './lesson-details';
import { LessonVideo } from './lesson-video';
import { PpqSection } from './ppq-section';
import { VideoQuestionsSection } from './video-questions-section';

const JUMPS = [
  { id: 'lesson-title', key: 'details' },
  { id: 'lesson-video-title', key: 'video' },
  { id: 'lesson-chapters-title', key: 'chapters' },
  { id: 'lesson-ppq-title', key: 'ppq' },
  { id: 'lesson-files-title', key: 'files' },
] as const;

/** What a finished lesson has; each line jumps to its part. The first open one is marked. */
function Checklist({ lesson }: { lesson: TutorLessonDto }) {
  const t = useTranslations('lessonEditor.checklist');
  const videoReady = lesson.video?.status === 'READY';
  const chapters = useChapters(videoReady && lesson.video ? lesson.video.id : null);
  const questions = usePastPaperQuestions(lesson.id);
  const done = {
    details: Boolean(lesson.title && lesson.description),
    video: videoReady,
    chapters: (chapters.data?.chapters.length ?? 0) > 0,
    ppq: (questions.data?.questions.length ?? 0) > 0,
    files: lesson.attachments.length > 0,
  };
  const loading = questions.isPending || (videoReady && chapters.isPending);
  const next = loading ? null : JUMPS.find((item) => !done[item.key])?.key;
  return (
    <AsideGroup title={t('title')}>
      <ul className="-mx-2 flex flex-col">
        {JUMPS.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-control px-2 text-sm lg:min-h-9',
                item.key === next ? 'bg-highlight font-semibold' : 'hover:bg-surface-muted',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-[1.125rem] shrink-0 items-center justify-center rounded-full',
                  done[item.key] ? 'bg-text text-surface' : 'border border-text-muted',
                )}
              >
                {done[item.key] ? <Check className="size-3" strokeWidth={3} /> : null}
              </span>
              {t(item.key)}
              {done[item.key] ? <span className="sr-only"> ({t('done')})</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </AsideGroup>
  );
}

function Editor({
  lesson,
  curriculum,
  place,
}: {
  lesson: TutorLessonDto;
  curriculum: CurriculumDto;
  place: { unitNumber: number; unitTitle: string; subunitTitle: string };
}) {
  const t = useTranslations('lessonEditor');
  const course = useEditedCourse();
  const rules = useEditRules();
  const syllabus = useSyllabus(course.subject.id);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lessonForm = useLessonForm(lesson);
  const { isDirty, isSubmitting } = lessonForm;
  const tags = syllabus.data ?? [];
  const all = curriculum.units.flatMap((unit) => unit.subunits.flatMap((item) => item.lessons));
  const index = all.findIndex((item) => item.id === lesson.id);
  const neighbour = (offset: number, key: 'previous' | 'next') => {
    const target = all[index + offset];
    return target
      ? { href: routes.lesson(course.id, target.id), label: t(key, { title: target.title }) }
      : null;
  };

  return (
    <FocusFrame
      back={{ href: routes.curriculum(course.id), label: t('back') }}
      eyebrow={course.title}
      title={t('unit', { number: place.unitNumber, unit: place.unitTitle })}
      previous={neighbour(-1, 'previous')}
      next={neighbour(1, 'next')}
      unsaved={isDirty}
      status={
        rules.canEdit ? (
          <span role="status" className="max-md:hidden">
            {isDirty ? t('details.unsaved') : t('details.allSaved')}
          </span>
        ) : undefined
      }
      actions={
        rules.canEdit ? (
          <Button type="submit" form={LESSON_FORM_ID} loading={isSubmitting} disabled={!isDirty}>
            {t('details.save')}
          </Button>
        ) : undefined
      }
      asideLabel={t('settings')}
      aside={
        <>
          <LessonSettings {...lessonForm} />
          <Checklist lesson={lesson} />
        </>
      }
    >
      <div className="flex flex-col gap-4 empty:hidden">
        <StatusNotice course={course} />
        <EditNotice />
      </div>
      <div className="flex flex-col gap-4">
        <h1 className="sr-only">{lesson.title}</h1>
        <p className="text-sm text-text-muted">
          {t('position', { number: index + 1, total: all.length, subunit: place.subunitTitle })}
        </p>
        <nav aria-label={t('jumpLabel')} className="-mx-4 overflow-x-auto px-4 lg:hidden">
          <ul className="flex min-w-max gap-2">
            {JUMPS.map((jump) => (
              <li key={jump.id}>
                <a
                  href={`#${jump.id}`}
                  className="inline-flex min-h-11 items-center rounded-control border border-border-strong bg-surface px-3 text-sm"
                >
                  {t(`jump.${jump.key}`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <LessonText {...lessonForm} />
      </div>
      <LessonVideo lesson={lesson} videoRef={videoRef} />
      <VideoQuestionsSection lesson={lesson} videoRef={videoRef} />
      <ChaptersSection lesson={lesson} syllabus={tags} videoRef={videoRef} />
      <PpqSection lesson={lesson} syllabus={tags} />
      <FilesSection lesson={lesson} />
    </FocusFrame>
  );
}

/** T-STR-03, 05..07, T-VID-01..07, T-PPQ-01..04: one lesson of the edited course. */
export function LessonEditor({ lessonId }: { lessonId: string }) {
  const t = useTranslations('lessonEditor');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const curriculum = useCurriculum(course.id);
  const lesson = useLesson(lessonId);

  const bar = {
    back: { href: routes.curriculum(course.id), label: t('back') },
    eyebrow: course.title,
    title: t('metaTitle'),
  };
  if (!/^\d+$/.test(lessonId)) return <NotFoundContent />;
  if (lesson.isError && lesson.error instanceof ApiError && lesson.error.status === 404) {
    return <NotFoundContent />;
  }
  if (lesson.isPending || curriculum.isPending) {
    return (
      <FocusFrame {...bar}>
        <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-72 rounded-card" />
          <Skeleton className="h-48 rounded-card" />
        </div>
      </FocusFrame>
    );
  }
  if (lesson.isError || curriculum.isError) {
    return (
      <FocusFrame {...bar}>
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
      </FocusFrame>
    );
  }
  // A lesson of another course (or just deleted) is not found here.
  const place = findLesson(curriculum.data, lessonId);
  if (!place) return <NotFoundContent />;
  return (
    <Editor
      key={lessonId}
      curriculum={curriculum.data}
      lesson={lesson.data}
      place={{
        unitNumber: place.unitNumber,
        unitTitle: place.unit.title,
        subunitTitle: place.subunit.title,
      }}
    />
  );
}
