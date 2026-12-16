import type { PartUrlsDto, VideoStatusDto } from './videos.dto';

/** UPLOADING, PROCESSING, READY, FAILED... */
export type VideoProcessingStatus = VideoStatusDto['status'];

/** A presigned URL for one part of a multipart upload. */
export type PartUrl = PartUrlsDto['parts'][number];
