import type { JsonResponse, QueryParams } from '../core/request';

/** Filters and paging of the public course search. */
export type PublicCourseQuery = QueryParams<'/api/v1/public/courses', 'get'>;

/** One page of the public course search. */
export type PublicCoursePage = JsonResponse<'/api/v1/public/courses', 'get'>;
