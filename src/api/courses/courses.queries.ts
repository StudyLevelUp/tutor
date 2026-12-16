'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { isNumericId, notRetried } from '../core/request';
import { useCoursesApi } from './courses.api';
import type { TutorCourseDto } from './courses.dto';
import { courseKeys } from './courses.keys';

/** My courses with status, enrolments and rating (T-CRS-06). Always fresh (no notifications, §3). */
export function useTutorCourses() {
  const courses = useCoursesApi();
  return useQuery({
    queryKey: courseKeys.courses,
    queryFn: () => courses.list(),
    staleTime: 0,
  });
}

/** One course with everything the editor needs. `courseId` may be invalid: 404 is not retried. */
export function useTutorCourse(courseId: string | null) {
  const courses = useCoursesApi();
  return useQuery({
    queryKey: courseKeys.course(courseId ?? ''),
    queryFn: () => courses.get(courseId ?? ''),
    enabled: isNumericId(courseId),
    retry: notRetried,
  });
}

/** After a course changes: store the new version and refresh the list. */
export function useStoreCourse() {
  const queryClient = useQueryClient();
  return useCallback(
    (course: TutorCourseDto) => {
      queryClient.setQueryData(courseKeys.course(course.id), course);
      void queryClient.invalidateQueries({ queryKey: courseKeys.courses });
    },
    [queryClient],
  );
}
