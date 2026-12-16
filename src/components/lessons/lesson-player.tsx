'use client';

import { queryKeys } from '@/api/query-keys';
import { useVideosApi } from '@/api/videos';
import { Button } from '@/ui/components/button';
import { HlsVideo } from '@/ui/components/hls-video';
import { Spinner } from '@/ui/components/spinner';
import { useQuery } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

/** Signed playback URLs expire; get a new one a little early. */
const EARLY_MS = 60_000;

/**
 * The tutor's own preview of a processed video (T-VID-04): a lesson video or
 * the course preview video. The chapter editor reads the position from
 * `videoRef` ("Add at current time").
 */
export function LessonPlayer({
  videoId,
  videoRef,
  label,
}: {
  videoId: string;
  videoRef?: RefObject<HTMLVideoElement | null>;
  /** Accessible name; defaults to the lesson video label. */
  label?: string;
}) {
  const t = useTranslations('lessonEditor.player');
  const tc = useTranslations('common');
  const videosApi = useVideosApi();
  const playback = useQuery({
    queryKey: queryKeys.playback(videoId),
    queryFn: () => videosApi.getPlayback(videoId),
    staleTime: (query) =>
      query.state.data
        ? Math.max(0, new Date(query.state.data.expiresAt).getTime() - Date.now() - EARLY_MS)
        : 0,
    refetchOnWindowFocus: false,
  });

  if (playback.isPending) {
    return (
      <div
        role="status"
        aria-label={tc('loading')}
        className="flex aspect-video w-full items-center justify-center rounded-control bg-surface-muted"
      >
        <Spinner className="size-8 text-primary" />
      </div>
    );
  }
  if (playback.isError) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-control bg-surface-muted p-4 text-center">
        <CircleAlert aria-hidden="true" className="size-8 text-danger" />
        <p>{t('loadError')}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => void playback.refetch()}>
          {tc('retry')}
        </Button>
      </div>
    );
  }
  return (
    <HlsVideo
      key={playback.data.manifestUrl}
      src={playback.data.manifestUrl}
      poster={playback.data.thumbnailUrl ?? undefined}
      videoRef={videoRef}
      aria-label={label ?? t('label')}
      className="rounded-control"
      preload="metadata"
      onFatalError={({ network }) => {
        // Usually an expired signed URL: fetch a new manifest.
        if (network) void playback.refetch();
      }}
    />
  );
}
