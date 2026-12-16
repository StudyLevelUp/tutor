'use client';

import { useCallback, useState } from 'react';

/**
 * State for a dialog about one item (e.g. "Delete X?"). Closing keeps the
 * item, so the dialog's text doesn't go blank while it fades out.
 */
export function useDialogTarget<T>() {
  const [target, setTarget] = useState<T | null>(null);
  const [open, setOpen] = useState(false);
  const show = useCallback((item: T) => {
    setTarget(item);
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  const onOpenChange = useCallback((next: boolean) => {
    if (!next) setOpen(false);
  }, []);
  return { target, open, show, close, onOpenChange };
}
