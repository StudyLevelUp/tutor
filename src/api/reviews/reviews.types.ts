import type { JsonResponse, QueryParams } from '../core/request';

/** Paging and filters: star rating, replied or not. */
export type ReviewQuery = QueryParams<'/api/v1/tutor/courses/{courseId}/reviews', 'get'>;

/** One page of reviews with paging metadata. */
export type ReviewPage = JsonResponse<'/api/v1/tutor/courses/{courseId}/reviews', 'get'>;
