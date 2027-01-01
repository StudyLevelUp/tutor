'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth, useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { AuthShell } from '@/shared/components/auth-shell';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { isEmail } from '@/shared/lib/contact';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { firstName } from '@/shared/lib/user';
import { Link } from '@/i18n/navigation';
import { Checkbox, Input } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRedirectIfSignedIn } from './use-redirect-if-signed-in';
import { SubmitButton } from '@/shared/components/submit-button';

/** Tutor login with email and password (T-AUTH-02). Accounts come from an invitation. */
export function LoginForm({ returnTo }: { returnTo: string }) {
  const t = useTranslations('auth');
  const tt = useTranslations('tutorAuth');
  const tc = useTranslations('common');
  const authApi = useAuthApi();
  const { signIn } = useAuth();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  useRedirectIfSignedIn(returnTo);

  const schema = z.object({
    email: z.string().trim().refine(isEmail, t('validation.email')),
    password: z.string().min(1, t('validation.required')),
    rememberMe: z.boolean(),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const auth = await authApi.login(values);
      signIn(auth);
      const name = firstName(auth.user);
      if (name) toast.success(t('welcome', { name }));
    } catch (error) {
      setFormError(errorMessage(error));
      if (error instanceof ApiError && error.code === 'AUTH_INVALID_CREDENTIALS') {
        form.setValue('password', '');
        form.setFocus('password');
      }
    }
  });

  return (
    <AuthShell title={tt('loginTitle')} subtitle={tt('loginSubtitle')} footer={tt('inviteOnly')}>
      <form
        method="post"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4"
      >
        <FormAlert message={formError} />
        <FormField id="email" label={t('register.email')} error={errors.email?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('email')}
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>
        <FormField id="password" label={t('login.password')} error={errors.password?.message}>
          {(field) => (
            <PasswordInput
              {...field}
              {...form.register('password')}
              autoComplete="current-password"
              showLabel={tc('showPassword')}
              hideLabel={tc('hidePassword')}
            />
          )}
        </FormField>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
            <Checkbox {...form.register('rememberMe')} />
            {t('login.rememberMe')}
          </label>
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center font-medium text-text underline underline-offset-4 hover:no-underline"
          >
            {t('login.forgot')}
          </Link>
        </div>
        <SubmitButton variant="highlight" size="lg" fullWidth loading={isSubmitting}>
          {t('login.submit')}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
