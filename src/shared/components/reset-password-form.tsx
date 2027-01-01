'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth, useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Input } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { CircleCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert, FormField } from './form-field';
import { formatMobile, meetsPasswordRule } from '../lib/contact';
import { useErrorMessage } from '../lib/use-error-message';
import { AuthShell } from './auth-shell';
import { PasswordChecklist } from './password-checklist';
import { SubmitButton } from './submit-button';

/**
 * S-AUTH-04, step 2: a new password with the token from the email link, or
 * with the 6-digit SMS code. On success every device is signed out.
 */
export function ResetPasswordForm({
  token,
  identifier,
}: {
  token: string | null;
  identifier: string | null;
}) {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const authApi = useAuthApi();
  const { status, signOut } = useAuth();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const usesCode = !token && identifier !== null;

  const schema = z
    .object({
      code: z.string().trim(),
      newPassword: z.string().refine(meetsPasswordRule, t('validation.password')),
      confirmPassword: z.string(),
    })
    .superRefine((values, ctx) => {
      if (usesCode && !/^\d{6}$/.test(values.code)) {
        ctx.addIssue({ code: 'custom', path: ['code'], message: t('validation.code') });
      }
      if (values.confirmPassword !== values.newPassword) {
        ctx.addIssue({
          code: 'custom',
          path: ['confirmPassword'],
          message: t('validation.passwordMismatch'),
        });
      }
    });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { code: '', newPassword: '', confirmPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const newPassword = useWatch({ control: form.control, name: 'newPassword' });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.resetPassword(
        usesCode
          ? { identifier, code: values.code, newPassword: values.newPassword }
          : { token: token ?? '', newPassword: values.newPassword },
      );
      // The API signed out every device, this one included.
      if (status === 'authenticated') await signOut();
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'AUTH_RESET_CODE_INVALID') {
        form.setError('code', { message: errorMessage(error) });
        form.setFocus('code');
        return;
      }
      if (error instanceof ApiError && error.code === 'AUTH_WEAK_PASSWORD') {
        form.setError('newPassword', { message: errorMessage(error) });
        return;
      }
      setFormError(errorMessage(error));
    }
  });

  if (!token && !identifier) {
    return (
      <AuthShell title={t('reset.missingTitle')} subtitle={t('reset.missingText')}>
        <Button asChild size="lg" fullWidth>
          <Link href="/forgot-password">{t('reset.requestNew')}</Link>
        </Button>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell title={t('reset.successTitle')}>
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <CircleCheck aria-hidden="true" className="size-12 animate-check-pop text-success" />
          <p>{t('reset.successText')}</p>
        </div>
        <Button asChild size="lg" fullWidth>
          <Link href="/login">{t('reset.goToLogin')}</Link>
        </Button>
      </AuthShell>
    );
  }

  const rules = {
    length: t('passwordRules.length'),
    letter: t('passwordRules.letter'),
    number: t('passwordRules.number'),
  };

  return (
    <AuthShell
      title={t('reset.title')}
      subtitle={
        usesCode && identifier
          ? t('reset.subtitleCode', { mobile: formatMobile(identifier) })
          : t('reset.subtitleToken')
      }
    >
      <form
        method="post"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4"
      >
        <FormAlert message={formError} />
        {usesCode ? (
          <FormField id="code" label={t('reset.code')} error={errors.code?.message}>
            {(field) => (
              <Input
                {...field}
                {...form.register('code')}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="tracking-[0.4em]"
              />
            )}
          </FormField>
        ) : null}
        <FormField
          id="newPassword"
          label={t('reset.newPassword')}
          error={errors.newPassword?.message}
        >
          {(field) => (
            <div className="flex flex-col gap-2">
              <PasswordInput
                {...field}
                {...form.register('newPassword')}
                autoComplete="new-password"
                showLabel={tc('showPassword')}
                hideLabel={tc('hidePassword')}
              />
              <PasswordChecklist value={newPassword} labels={rules} />
            </div>
          )}
        </FormField>
        <FormField
          id="confirmPassword"
          label={t('reset.confirmPassword')}
          error={errors.confirmPassword?.message}
        >
          {(field) => (
            <PasswordInput
              {...field}
              {...form.register('confirmPassword')}
              autoComplete="new-password"
              showLabel={tc('showPassword')}
              hideLabel={tc('hidePassword')}
            />
          )}
        </FormField>
        <SubmitButton variant="highlight" size="lg" fullWidth loading={isSubmitting}>
          {t('reset.submit')}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
