'use client';

import { Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from './button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';
import { Spinner } from './spinner';

export interface ImageCropLabels {
  title: string;
  hint: string;
  zoom: string;
  zoomIn: string;
  zoomOut: string;
  cancel: string;
  apply: string;
}

interface Crop {
  zoom: number;
  /** Offset of the image centre from the frame centre, in frame pixels. */
  x: number;
  y: number;
}

const MAX_ZOOM = 4;
const KEY_STEP = 10;

function clampCrop(
  crop: Crop,
  natural: { w: number; h: number },
  frame: { w: number; h: number },
): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom));
  const scale = Math.max(frame.w / natural.w, frame.h / natural.h) * zoom;
  const maxX = Math.max(0, (natural.w * scale - frame.w) / 2);
  const maxY = Math.max(0, (natural.h * scale - frame.h) / 2);
  return {
    zoom,
    x: Math.min(maxX, Math.max(-maxX, crop.x)),
    y: Math.min(maxY, Math.max(-maxY, crop.y)),
  };
}

/** Draws the framed part of the image to a canvas and returns it as a JPEG. */
async function renderCrop(
  image: HTMLImageElement,
  crop: Crop,
  frame: { w: number; h: number },
  outputWidth: number,
): Promise<Blob> {
  const natural = { w: image.naturalWidth, h: image.naturalHeight };
  const scale = Math.max(frame.w / natural.w, frame.h / natural.h) * crop.zoom;
  const sw = frame.w / scale;
  const sh = frame.h / scale;
  const sx = natural.w / 2 - (frame.w / 2 + crop.x) / scale;
  const sy = natural.h / 2 - (frame.h / 2 + crop.y) / scale;
  // Never upscale past the source pixels.
  const width = Math.round(Math.min(outputWidth, sw));
  const height = Math.round((width * frame.h) / frame.w);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not crop the image'));
      },
      'image/jpeg',
      0.9,
    );
  });
}

function Cropper({
  file,
  aspect,
  outputWidth,
  labels,
  round,
  onCancel,
  onCropped,
}: {
  file: File;
  aspect: number;
  outputWidth: number;
  labels: ImageCropLabels;
  round: boolean;
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ pointerId: number; startX: number; startY: number; crop: Crop } | null>(
    null,
  );

  // A data URL (not an object URL) survives StrictMode's effect re-run.
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSrc(reader.result);
    };
    reader.readAsDataURL(file);
    return () => {
      reader.abort();
    };
  }, [file]);

  useEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFrameWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const frame = { w: frameWidth, h: frameWidth / aspect };
  const ready = natural !== null && frameWidth > 0;
  const scale = ready ? Math.max(frame.w / natural.w, frame.h / natural.h) * crop.zoom : 1;
  const update = (next: Crop) => {
    if (natural) setCrop(clampCrop(next, natural, frame));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      crop,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (start?.pointerId !== event.pointerId) return;
    update({
      ...start.crop,
      x: start.crop.x + event.clientX - start.startX,
      y: start.crop.y + event.clientY - start.startY,
    });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      update({ ...crop, x: crop.x + move[0], y: crop.y + move[1] });
    } else if (event.key === '+' || event.key === '=') {
      update({ ...crop, zoom: crop.zoom + 0.1 });
    } else if (event.key === '-') {
      update({ ...crop, zoom: crop.zoom - 0.1 });
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{labels.title}</DialogTitle>
        <DialogDescription>{labels.hint}</DialogDescription>
      </DialogHeader>
      <div
        ref={frameRef}
        role="img"
        aria-label={labels.title}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onKeyDown={onKeyDown}
        onWheel={(event) => {
          update({ ...crop, zoom: crop.zoom - event.deltaY / 500 });
        }}
        className="relative mt-4 w-full cursor-grab touch-none overflow-hidden rounded-control bg-surface-muted select-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none active:cursor-grabbing"
        style={{ aspectRatio: String(aspect) }}
      >
        {src ? (
          // A plain <img>: this package has no next/image, and the source is a local data URL.
          <img
            ref={imageRef}
            src={src}
            alt=""
            draggable={false}
            onLoad={(event) => {
              const image = event.currentTarget;
              setNatural({ w: image.naturalWidth, h: image.naturalHeight });
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 max-w-none origin-center"
            style={
              ready
                ? {
                    width: natural.w * scale,
                    height: natural.h * scale,
                    transform: `translate(calc(-50% + ${String(crop.x)}px), calc(-50% + ${String(crop.y)}px))`,
                  }
                : { visibility: 'hidden' }
            }
          />
        ) : null}
        {ready ? null : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner className="size-8 text-primary" />
          </div>
        )}
        {round ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgb(0_0_0/0.45)]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-control ring-2 ring-white/80 ring-inset"
          />
        )}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={labels.zoomOut}
          disabled={!ready || crop.zoom <= 1}
          onClick={() => {
            update({ ...crop, zoom: crop.zoom - 0.25 });
          }}
        >
          <Minus aria-hidden="true" className="size-5" />
        </Button>
        <input
          type="range"
          aria-label={labels.zoom}
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          disabled={!ready}
          onChange={(event) => {
            update({ ...crop, zoom: Number(event.target.value) });
          }}
          className="h-11 flex-1 accent-primary"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={labels.zoomIn}
          disabled={!ready || crop.zoom >= MAX_ZOOM}
          onClick={() => {
            update({ ...crop, zoom: crop.zoom + 0.25 });
          }}
        >
          <Plus aria-hidden="true" className="size-5" />
        </Button>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button
          type="button"
          variant="highlight"
          loading={busy}
          disabled={!ready}
          onClick={() => {
            const image = imageRef.current;
            if (!image) return;
            setBusy(true);
            void renderCrop(image, crop, frame, outputWidth)
              .then(onCropped)
              .finally(() => {
                setBusy(false);
              });
          }}
        >
          {labels.apply}
        </Button>
      </DialogFooter>
    </>
  );
}

/**
 * Crop an image to a fixed aspect ratio before upload (1:1 profile photos,
 * 16:9 thumbnails). Drag or use the arrow keys to move, the slider, wheel or
 * +/- to zoom. Returns a JPEG at most `outputWidth` pixels wide.
 */
export function ImageCropDialog({
  file,
  aspect,
  outputWidth,
  labels,
  round = false,
  onCancel,
  onCropped,
}: {
  /** The picked file; the dialog is open while this is set. */
  file: File | null;
  aspect: number;
  outputWidth: number;
  labels: ImageCropLabels;
  /** Show a round mask (profile photos). */
  round?: boolean;
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}) {
  return (
    <Dialog
      open={file !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        {file ? (
          <Cropper
            key={`${file.name}-${String(file.size)}-${String(file.lastModified)}`}
            file={file}
            aspect={aspect}
            outputWidth={outputWidth}
            labels={labels}
            round={round}
            onCancel={onCancel}
            onCropped={onCropped}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
