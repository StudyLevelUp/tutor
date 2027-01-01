'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth, useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { AuthShell } from '@/shared/components/auth-shell';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { PasswordChecklist } from '@/shared/components/password-checklist';
import { meetsPasswordRule } from '@/shared/lib/contact';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { brand } from '@/config/brand';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Input } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { routes } from '@/lib/routes';
import { SubmitButton } from '@/shared/components/submit-button';

/**
 * T-AUTH-01: the link from the invitation email. The tutor picks a name and a
 * password, is signed in, and lands on Profile with the onboarding checklist.
 */
export function AcceptInviteForm({ token }: { token: string | null }) {
  const t = useTranslations('auth');
  const tt = useTranslations('tutorAuth');
  const tc = useTranslations('common');
  const authApi = useAuthApi();
  const { signIn } = useAuth();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const schema = z
    .object({
      fullName: z.string().trim().min(2, t('validation.name')).max(120, t('validation.name')),
      displayName: z.string().trim().max(80, tt('displayNameTooLong')),
      password: z.string().refine(meetsPasswordRule, t('validation.password')),
      confirmPassword: z.string(),
    })
    .refine((values) => values.password === values.confirmPassword, {
      path: ['confirmPassword'],
      error: t('validation.passwordMismatch'),
    });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', displayName: '', password: '', confirmPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const password = useWatch({ control: form.control, name: 'password' });

  if (!token || invalid) {
    return (
      <AuthShell title={tt('inviteInvalidTitle')} subtitle={tt('inviteInvalidText')}>
        <Button asChild size="lg" fullWidth>
          <Link href={routes.login}>{t('login.submit')}</Link>
        </Button>
      </AuthShell>
    );
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const auth = await authApi.acceptInvite({
        token,
        fullName: values.fullName,
        ...(values.displayName ? { displayName: values.displayName } : {}),
        password: values.password,
        rememberMe: true,
      });
      signIn(auth);
      toast.success(tt('inviteWelcome', { app: brand.apps.tutor }));
      router.replace(`${routes.profile}?welcome=1`);
    } catch (error) {
      // A malformed token fails validation on the `token` field; treat it like an expired one.
      if (
        error instanceof ApiError &&
        (error.code === 'AUTH_INVITE_INVALID' || 'token' in error.fieldErrors())
      ) {
        setInvalid(true);
      } else {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <AuthShell title={tt('inviteTitle', { app: brand.name })} subtitle={tt('inviteSubtitle')}>
      <form
        method="post"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4"
      >
        <FormAlert message={formError} />
        <FormField id="fullName" label={t('register.fullName')} error={errors.fullName?.message}>
          {(field) => <Input {...field} {...form.register('fullName')} autoComplete="name" />}
        </FormField>
        <FormField
          id="displayName"
          label={tt('displayName')}
          hint={tt('displayNameHint')}
          error={errors.displayName?.message}
        >
          {(field) => (
            <Input {...field} {...form.register('displayName')} autoComplete="nickname" />
          )}
        </FormField>
        <FormField id="password" label={t('register.password')} error={errors.password?.message}>
          {(field) => (
            <div className="flex flex-col gap-2">
              <PasswordInput
                {...field}
                {...form.register('password')}
                autoComplete="new-password"
                showLabel={tc('showPassword')}
                hideLabel={tc('hidePassword')}
              />
              <PasswordChecklist
                value={password}
                labels={{
                  length: t('passwordRules.length'),
                  letter: t('passwordRules.letter'),
                  number: t('passwordRules.number'),
                }}
              />
            </div>
          )}
        </FormField>
        <FormField
          id="confirmPassword"
          label={tt('confirmPassword')}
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
          {tt('inviteSubmit')}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
