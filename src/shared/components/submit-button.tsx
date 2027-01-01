'use client';

import { Button, type ButtonProps } from '@/ui/components/button';
import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/**
 * The button of a form with a password. Until the page's code is running the
 * browser would send the form itself and put what was typed in the address bar,
 * so the button only becomes a submit button once the page can handle it. Such
 * a form also has method="post", which keeps its values out of the address.
 */
export function SubmitButton(props: Omit<ButtonProps, 'type' | 'asChild'>) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return <Button type={ready ? 'submit' : 'button'} {...props} />;
}
