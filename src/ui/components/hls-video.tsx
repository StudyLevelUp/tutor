'use client';

import type Hls from 'hls.js';
import { useEffect, useRef, type ComponentProps, type RefObject } from 'react';
import { cn } from '../lib/utils';

/** A quality the viewer can pick; `index` -1 is automatic. */
export interface HlsQuality {
  index: number;
  height: number;
}

export interface HlsControls {
  /** Available qualities, highest first (empty with the browser's own HLS). */
  qualities: HlsQuality[];
  /** -1 for automatic. */
  setQuality: (index: number) => void;
}

/**
 * Plays an HLS manifest (signed URL from the API) with hls.js, loaded on
 * demand so pages without video never download it; falls back to the
 * browser's own HLS where Media Source Extensions are missing (iPhone).
 *
 * Keep players behind this wrapper: when video moves to Cloudflare Stream
 * only this component changes.
 */
export function HlsVideo({
  src,
  className,
  onFatalError,
  onControls,
  startPosition,
  videoRef,
  ...props
}: Omit<ComponentProps<'video'>, 'src' | 'ref'> & {
  src: string;
  /**
   * Playback cannot continue. `network` is true for load failures, which
   * usually means the signed URLs expired: fetch a new manifest and resume.
   */
  onFatalError?: (details: { network: boolean }) => void;
  /** Quality controls, once the manifest is loaded (hls.js only). */
  onControls?: (controls: HlsControls) => void;
  /** Seconds to start from. */
  startPosition?: number;
  /** Gives the caller the element, e.g. to read `currentTime` or seek. */
  videoRef?: RefObject<HTMLVideoElement | null>;
}) {
  const localRef = useRef<HTMLVideoElement | null>(null);
  const ref = videoRef ?? localRef;
  const callbacks = useRef({ onFatalError, onControls });
  useEffect(() => {
    callbacks.current = { onFatalError, onControls };
  }, [onFatalError, onControls]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let hls: Hls | null = null;
    let cancelled = false;
    const fail = (network: boolean) => {
      callbacks.current.onFatalError?.({ network });
    };
    const onNativeError = () => {
      // MEDIA_ERR_NETWORK (2) and MEDIA_ERR_SRC_NOT_SUPPORTED (4, also a 403 playlist).
      const code = video.error?.code;
      fail(code === 2 || code === 4);
    };

    void import('hls.js').then(
      ({ default: HlsJs }) => {
        if (cancelled) return;
        if (HlsJs.isSupported()) {
          const player = new HlsJs({
            startPosition: startPosition ?? -1,
            capLevelToPlayerSize: true,
          });
          hls = player;
          player.on(HlsJs.Events.ERROR, (_event, data) => {
            if (data.fatal) fail(data.type === HlsJs.ErrorTypes.NETWORK_ERROR);
          });
          player.on(HlsJs.Events.MANIFEST_PARSED, () => {
            callbacks.current.onControls?.({
              qualities: player.levels
                .map((level, index) => ({ index, height: level.height }))
                .sort((a, b) => b.height - a.height),
              setQuality: (index) => {
                player.currentLevel = index;
              },
            });
          });
          player.loadSource(src);
          player.attachMedia(video);
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.addEventListener('error', onNativeError);
          video.src = src;
          if (startPosition) {
            video.addEventListener(
              'loadedmetadata',
              () => {
                video.currentTime = startPosition;
              },
              { once: true },
            );
          }
        } else {
          fail(false);
        }
      },
      () => {
        fail(true);
      },
    );

    return () => {
      cancelled = true;
      video.removeEventListener('error', onNativeError);
      hls?.destroy();
    };
  }, [src, startPosition, ref]);

  return (
    <video
      ref={ref}
      className={cn('aspect-video w-full bg-text', className)}
      playsInline
      controls
      {...props}
    />
  );
}
