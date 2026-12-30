'use client';

import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { Toaster as SonnerToaster, type ToasterProps } from 'sonner';
import { Spinner } from './spinner';

/**
 * Short messages: a black bar at the foot of the page, clear of the page title.
 * On phones it stays above the save bar. Use `toast()` to show one.
 */
export function Toaster({ closeLabel, ...props }: ToasterProps & { closeLabel: string }) {
  return (
    <SonnerToaster
      position="bottom-center"
      closeButton
      // The library's phone list is a full screen wide on top of its side offset.
      className="max-[600px]:w-[calc(100vw-2rem)]!"
      offset={24}
      mobileOffset={{ bottom: 96, left: 16, right: 16 }}
      icons={{
        success: <CircleCheck aria-hidden="true" className="size-5 text-highlight" />,
        error: <CircleAlert aria-hidden="true" className="size-5 text-highlight" />,
        loading: <Spinner className="size-5 text-highlight" />,
        close: <X aria-hidden="true" className="size-4" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: closeLabel,
        classNames: {
          // As wide as its text, centred.
          toast:
            'inset-x-0! mx-auto! w-fit! max-w-[min(26rem,calc(100vw-2rem))]! gap-3! rounded-control! border-0! bg-text! py-3! pr-12! pl-4! font-sans! text-sm! text-surface! shadow-none!',
          title: 'font-medium!',
          description: 'text-surface/75!',
          icon: 'm-0! size-5!',
          actionButton:
            'h-8! rounded-inner! bg-transparent! px-2! text-sm! font-semibold! text-highlight! underline underline-offset-4',
          closeButton:
            'top-1/2! right-1.5! left-auto! size-8! -translate-y-1/2! transform-none! rounded-inner! border-0! bg-transparent! text-surface/70! hover:bg-surface/15! hover:text-surface!',
        },
      }}
      {...props}
    />
  );
}

export { toast } from 'sonner';
