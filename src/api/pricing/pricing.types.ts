import type { QueryParams } from '../core/request';

/** `?year=` of the earnings summary (default: this year). */
export type EarningsQuery = QueryParams<'/api/v1/tutor/earnings', 'get'>;
