import type { JsonResponse, QueryParams } from '../core/request';
import type { CourseReportDto } from './reports.dto';

/** Paging and the status filter. */
export type ReportQuery = QueryParams<'/api/v1/tutor/courses/{courseId}/reports', 'get'>;

/** One page of reports with paging metadata. */
export type ReportPage = JsonResponse<'/api/v1/tutor/courses/{courseId}/reports', 'get'>;

export type ReportStatus = CourseReportDto['status'];
