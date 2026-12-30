'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type TutorAchievementDto, useAchievementsApi } from '@/api/achievements';
import { queryKeys } from '@/api/query-keys';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Input, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { EARLIEST_YEAR, achievementYearValid } from '@/lib/qualification-years';

const MAX_DESCRIPTION = 1000;

function AchievementForm({
  achievement,
  onDone,
}: {
  achievement: TutorAchievementDto | null;
  onDone: () => void;
}) {
  const t = useTranslations('qualifications');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const achievementsApi = useAchievementsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const currentYear = new Date().getFullYear();

  const schema = z.object({
    title: z.string().trim().min(2, ta('validation.required')).max(200),
    achievedYear: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === '' ||
          (/^\d{4}$/.test(value) && achievementYearValid(Number(value), currentYear)),
        t('yearRange', { min: EARLIEST_YEAR, max: currentYear }),
      ),
    description: z
      .string()
      .trim()
      .max(MAX_DESCRIPTION, t('tooLong', { max: MAX_DESCRIPTION })),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: achievement?.title ?? '',
      achievedYear: achievement?.achievedYear ? String(achievement.achievedYear) : '',
      description: achievement?.description ?? '',
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      title: values.title,
      achievedYear: values.achievedYear ? Number(values.achievedYear) : null,
      description: values.description || null,
    };
    try {
      if (achievement) {
        await achievementsApi.update(achievement.id, body);
      } else {
        await achievementsApi.create(body);
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.achievements });
      toast.success(achievement ? t('updated') : t('added'));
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
      <FormField
        id="a-title"
        label={t('achievementTitle')}
        hint={t('achievementTitleHint')}
        error={errors.title?.message}
      >
        {(field) => <Input {...field} {...form.register('title')} />}
      </FormField>
      <FormField
        id="a-year"
        label={t('achievedYear')}
        optional={tc('optional')}
        error={errors.achievedYear?.message}
        className="max-w-40"
      >
        {(field) => (
          <Input {...field} {...form.register('achievedYear')} inputMode="numeric" maxLength={4} />
        )}
      </FormField>
      <FormField
        id="a-description"
        label={t('description')}
        optional={tc('optional')}
        error={errors.description?.message}
      >
        {(field) => <Textarea {...field} {...form.register('description')} rows={3} />}
      </FormField>
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="highlight" loading={isSubmitting}>
          {achievement ? tc('save') : t('add')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Add or edit an achievement (T-QUA-09). */
export function AchievementDialog({
  open,
  achievement,
  onOpenChange,
}: {
  open: boolean;
  achievement: TutorAchievementDto | null;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('qualifications');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')}>
        <DialogHeader>
          <DialogTitle>{achievement ? t('editAchievement') : t('addAchievement')}</DialogTitle>
          <DialogDescription>{t('dialogHint')}</DialogDescription>
        </DialogHeader>
        {open ? (
          <AchievementForm
            key={achievement?.id ?? 'new'}
            achievement={achievement}
            onDone={() => {
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
