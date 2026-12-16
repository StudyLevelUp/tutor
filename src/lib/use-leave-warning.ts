'use client';

import { useEffect } from 'react';

/**
 * Ask before closing or reloading the tab while `active` (unsaved changes or
 * an upload in progress, §8.4). Browsers show their own generic text.
 */
export function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [active]);
}
