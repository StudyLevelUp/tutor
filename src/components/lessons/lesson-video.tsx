'use client';

import { type TutorLessonDto, useLessonsApi, useStoreLesson } from '@/api/lessons';
import { queryKeys } from '@/api/query-keys';
import { useRunAction } from '@/lib/use-run-action';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';
import { EditorSection } from '@/components/common/section';
import { useEditRules, useEditedCourse } from '@/components/courses/editor/course-frame';
import { VideoUploadPanel } from '@/components/uploads/video-upload-panel';
import { LessonPlayer } from './lesson-player';

/**
 * T-VID-01..03, 06, 09: upload with pause/resume/cancel, processing status,
 * then the tutor's own player with Replace and Delete.
 */
export function LessonVideo({
  lesson,
  videoRef,
}: {
  lesson: TutorLessonDto;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations('lessonEditor.video');
  const lessonsApi = useLessonsApi();
  const course = useEditedCourse();
  const rules = useEditRules();
  const queryClient = useQueryClient();
  const run = useRunAction();
  const storeLesson = useStoreLesson(course.id);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.lesson(lesson.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.curriculum(course.id) });
  };

  return (
    <EditorSection
      id="lesson-video-title"
      title={t('title')}
      description={rules.canRestructure ? t('hint') : t('lockedHint')}
    >
      <VideoUploadPanel
        video={lesson.video}
        storageKey={`lesson-video:${lesson.id}`}
        disabled={!rules.canRestructure}
        highlight={rules.canRestructure}
        preview={
          lesson.video ? <LessonPlayer videoId={lesson.video.id} videoRef={videoRef} /> : undefined
        }
        onAttach={async (videoId) => {
          await run(async () => lessonsApi.attachVideo(lesson.id, videoId), t('uploaded'));
          await refresh();
        }}
        onRemove={async () => {
          const next = await run(async () => lessonsApi.removeVideo(lesson.id), t('removed'));
          if (!next) return false;
          storeLesson(next);
          return true;
        }}
        onSettled={(video) => {
          if (video.status === 'READY') {
            toast.success(t('ready'));
            void queryClient.invalidateQueries({ queryKey: queryKeys.chapters(video.id) });
          }
          void refresh();
        }}
      />
    </EditorSection>
  );
}
