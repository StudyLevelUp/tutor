'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { courseKeys } from '../courses/courses.keys';
import { notRetried } from '../core/request';
import { useCurriculumApi } from './curriculum.api';
import type { CurriculumDto } from './curriculum.dto';
import { curriculumKeys } from './curriculum.keys';
import type { LessonLocation } from './curriculum.types';

/** Units, subunits and lessons of a course (T-STR-01..04). */
export function useCurriculum(courseId: string) {
  const curriculum = useCurriculumApi();
  return useQuery({
    queryKey: curriculumKeys.curriculum(courseId),
    queryFn: () => curriculum.get(courseId),
    retry: notRetried,
  });
}

/**
 * After a curriculum change: keep the returned tree, and refresh the course
 * (lesson count, "needs review" flag) and the course list.
 */
export function useStoreCurriculum(courseId: string) {
  const queryClient = useQueryClient();
  return useCallback(
    (curriculum: CurriculumDto) => {
      queryClient.setQueryData(curriculumKeys.curriculum(courseId), curriculum);
      void queryClient.invalidateQueries({ queryKey: courseKeys.course(courseId) });
      void queryClient.invalidateQueries({ queryKey: courseKeys.courses });
    },
    [courseId, queryClient],
  );
}

/** Where a lesson sits in the tree, or null when it is not in this course. */
export function findLesson(curriculum: CurriculumDto, lessonId: string): LessonLocation | null {
  for (const [unitIndex, unit] of curriculum.units.entries()) {
    for (const subunit of unit.subunits) {
      const lesson = subunit.lessons.find((candidate) => candidate.id === lessonId);
      if (lesson) return { unit, unitNumber: unitIndex + 1, subunit, lesson };
    }
  }
  return null;
}
