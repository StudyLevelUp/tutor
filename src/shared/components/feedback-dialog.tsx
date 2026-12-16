'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useFeedbackApi } from '@/api/feedback';
import { usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { Label, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { MessageSquareHeart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useErrorMessage } from '../lib/use-error-message';
import { FormAlert, FormField } from './form-field';
import { StarPicker } from './star-picker';

const MAX_MESSAGE = 4000;

function FeedbackForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations('feedback');
  const tc = useTranslations('common');
  const feedbackApi = useFeedbackApi();
  const pathname = usePathname();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    rating: z.number().int().min(0).max(5),
    message: z.string().trim().min(2, t('messageRequired')).max(MAX_MESSAGE, t('messageTooLong')),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0, message: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const length = useWatch({ control: form.control, name: 'message' }).length;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      rating: values.rating || null,
      message: values.message,
      pageContext: pathname.slice(0, 200),
    };
    try {
      await feedbackApi.send(body);
      toast.success(t('thanks'));
      onDone();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="mt-4 flex flex-col gap-4"
    >
      <FormAlert message={formError} />
      <div className="flex flex-col gap-2">
        <Label asChild>
          <span>{t('ratingLabel')}</span>
        </Label>
        <Controller
          control={form.control}
          name="rating"
          render={({ field }) => (
            <StarPicker
              name="feedback-rating"
              label={t('ratingLabel')}
              size="md"
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </div>
      <FormField
        id="feedback-message"
        label={t('messageLabel')}
        hint={t('counter', { count: length, max: MAX_MESSAGE })}
        error={errors.message?.message}
      >
        {(field) => (
          <Textarea {...field} {...form.register('message')} rows={5} maxLength={MAX_MESSAGE} />
        )}
      </FormField>
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {t('send')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Pilot feedback about the app itself (S-RAT-06): an optional 1-5 rating and a
 * message. The page it was sent from goes along as context.
 */
export function FeedbackDialog({
  trigger,
}: {
  /** Renders the opener; call `open()` from it. */
  trigger: (open: () => void) => ReactNode;
}) {
  const t = useTranslations('feedback');
  const tc = useTranslations('common');
  const [open, setOpen] = useState(false);
  return (
    <>
      {trigger(() => {
        setOpen(true);
      })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <DialogTitle className="flex items-center gap-2 pr-10">
            <MessageSquareHeart aria-hidden="true" className="size-6 text-primary" />
            {t('title')}
          </DialogTitle>
          <DialogDescription className="mt-1">{t('intro')}</DialogDescription>
          {open ? (
            <FeedbackForm
              onDone={() => {
                setOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
