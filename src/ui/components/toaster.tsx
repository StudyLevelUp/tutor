'use client';

import { Toaster as SonnerToaster, type ToasterProps } from 'sonner';

/** App-wide toasts in the brand style. Use `toast()` from `sonner` to show one. */
export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      position="top-center"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'rounded-card! border-border! bg-surface! text-text! shadow-raised! font-sans! text-base!',
          description: 'text-text-muted!',
          success: 'text-success!',
          error: 'text-danger!',
        },
      }}
      {...props}
    />
  );
}

export { toast } from 'sonner';
