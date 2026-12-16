'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { courseKeys } from '../courses/courses.keys';
import { isNumericId, notRetried } from '../core/request';
import { curriculumKeys } from '../curriculum/curriculum.keys';
import { useLessonsApi } from './lessons.api';
import type { TutorLessonDto } from './lessons.dto';
import { lessonKeys } from './lessons.keys';

/** A lesson with its video and files. `lessonId` may be invalid: 404 is not retried. */
export function useLesson(lessonId: string | null) {
  const lessons = useLessonsApi();
  return useQuery({
    queryKey: lessonKeys.lesson(lessonId ?? ''),
    queryFn: () => lessons.get(lessonId ?? ''),
    enabled: isNumericId(lessonId),
    retry: notRetried,
  });
}

/** After a lesson change: keep it, and refresh the tree row and the course. */
export function useStoreLesson(courseId: string) {
  const queryClient = useQueryClient();
  return useCallback(
    (lesson: TutorLessonDto) => {
      queryClient.setQueryData(lessonKeys.lesson(lesson.id), lesson);
      void queryClient.invalidateQueries({ queryKey: curriculumKeys.curriculum(courseId) });
      void queryClient.invalidateQueries({ queryKey: courseKeys.course(courseId) });
    },
    [courseId, queryClient],
  );
}
