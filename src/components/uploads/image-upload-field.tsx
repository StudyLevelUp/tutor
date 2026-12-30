'use client';

import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { ImageCropDialog } from '@/ui/components/image-crop-dialog';
import { toast } from '@/ui/components/toaster';
import { ImageUp, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState, type ReactNode } from 'react';
import { FILE_RULES } from '@/lib/files';
import { useFileCheck } from '@/lib/use-file-message';

/**
 * Pick an image, check type and size, crop it to `aspect`, upload (T-PRO-02,
 * T-CRS-04). `preview` shows the current image. `onUpload` / `onRemove` call
 * the API and report their own errors; `onRemove` resolves true on success.
 */
export function ImageUploadField({
  hasImage,
  preview,
  aspect,
  outputWidth,
  round = false,
  disabled = false,
  labels,
  heading,
  onUpload,
  onRemove,
}: {
  hasImage: boolean;
  preview: ReactNode;
  aspect: number;
  outputWidth: number;
  round?: boolean;
  disabled?: boolean;
  labels: { add: string; change: string; remove: string; removeConfirm: string; hint: string };
  /** Text beside the picture; the buttons then move to the right end. */
  heading?: ReactNode;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<boolean>;
}) {
  const t = useTranslations('upload');
  const tc = useTranslations('common');
  const checkFile = useFileCheck();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const upload = async (blob: Blob) => {
    setPicked(null);
    setBusy('upload');
    try {
      await onUpload(new File([blob], 'image.jpg', { type: 'image/jpeg' }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      {preview}
      {heading ? (
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {heading}
          <p className="text-sm text-text-muted">{labels.hint}</p>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={heading && !hasImage ? 'highlight' : 'outline'}
            loading={busy === 'upload'}
            disabled={disabled || busy !== null}
            onClick={() => input.current?.click()}
          >
            <ImageUp aria-hidden="true" className="size-4" />
            {hasImage ? labels.change : labels.add}
          </Button>
          {hasImage ? (
            <Button
              type="button"
              variant="ghost"
              disabled={disabled || busy !== null}
              onClick={() => {
                setConfirmRemove(true);
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {labels.remove}
            </Button>
          ) : null}
        </div>
        {heading ? null : <p className="text-sm text-text-muted">{labels.hint}</p>}
        <input
          ref={input}
          type="file"
          accept={FILE_RULES.image.accept}
          className="sr-only"
          tabIndex={-1}
          aria-label={hasImage ? labels.change : labels.add}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            const problem = checkFile(file, 'image');
            if (problem) toast.error(problem);
            else setPicked(file);
          }}
        />
      </div>
      <ImageCropDialog
        file={picked}
        aspect={aspect}
        outputWidth={outputWidth}
        round={round}
        labels={{
          title: t('crop.title'),
          hint: t('crop.hint'),
          zoom: t('crop.zoom'),
          zoomIn: t('crop.zoomIn'),
          zoomOut: t('crop.zoomOut'),
          cancel: tc('cancel'),
          apply: t('crop.apply'),
        }}
        onCancel={() => {
          setPicked(null);
        }}
        onCropped={(blob) => void upload(blob)}
      />
      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={labels.removeConfirm}
        confirmLabel={labels.remove}
        cancelLabel={tc('cancel')}
        loading={busy === 'remove'}
        onConfirm={() => {
          setBusy('remove');
          void onRemove()
            .then((removed) => {
              if (removed) setConfirmRemove(false);
            })
            .finally(() => {
              setBusy(null);
            });
        }}
      />
    </div>
  );
}
