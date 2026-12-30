'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth, useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Input } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { toast } from '@/ui/components/toaster';
import { KeyRound, LogOut, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormSection } from '@/components/common/section';
import { PasswordChecklist } from './password-checklist';
import { markSignedOutOnPurpose } from '../lib/signed-out-on-purpose';
import { FormAlert, FormField } from './form-field';
import { meetsPasswordRule } from '../lib/contact';
import { useErrorMessage } from '../lib/use-error-message';

/** S-AUTH-07: change password; other devices are logged out by the API. */
function ChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('account');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const authApi = useAuthApi();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z
    .object({
      currentPassword: z.string().min(1, ta('validation.required')),
      newPassword: z.string().refine(meetsPasswordRule, ta('validation.password')),
      confirmPassword: z.string(),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      path: ['confirmPassword'],
      error: ta('validation.passwordMismatch'),
    });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const newPassword = useWatch({ control: form.control, name: 'newPassword' });
  const rules = {
    length: ta('passwordRules.length'),
    letter: ta('passwordRules.letter'),
    number: ta('passwordRules.number'),
  };

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword: next }) => {
    setFormError(null);
    try {
      await authApi.changePassword({ currentPassword, newPassword: next });
      toast.success(t('passwordChanged'));
      form.reset();
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'AUTH_CURRENT_PASSWORD_INCORRECT') {
        form.setError('currentPassword', { message: errorMessage(error) });
        form.setFocus('currentPassword');
      } else {
        setFormError(errorMessage(error));
      }
    }
  });

  const passwordProps = { showLabel: tc('showPassword'), hideLabel: tc('hidePassword') };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) form.reset();
        setFormError(null);
        onOpenChange(next);
      }}
    >
      <DialogContent closeLabel={tc('close')}>
        <DialogHeader>
          <DialogTitle>{t('changePassword')}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => void onSubmit(event)}
          className="mt-4 flex flex-col gap-4"
        >
          <FormAlert message={formError} />
          <FormField
            id="current-password"
            label={t('currentPassword')}
            error={errors.currentPassword?.message}
          >
            {(field) => (
              <PasswordInput
                {...field}
                {...form.register('currentPassword')}
                autoComplete="current-password"
                {...passwordProps}
              />
            )}
          </FormField>
          <FormField id="new-password" label={t('newPassword')} error={errors.newPassword?.message}>
            {(field) => (
              <div className="flex flex-col gap-2">
                <PasswordInput
                  {...field}
                  {...form.register('newPassword')}
                  autoComplete="new-password"
                  {...passwordProps}
                />
                <PasswordChecklist value={newPassword} labels={rules} />
              </div>
            )}
          </FormField>
          <FormField
            id="confirm-password"
            label={t('confirmPassword')}
            error={errors.confirmPassword?.message}
          >
            {(field) => (
              <PasswordInput
                {...field}
                {...form.register('confirmPassword')}
                autoComplete="new-password"
                {...passwordProps}
              />
            )}
          </FormField>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
              }}
            >
              {tc('cancel')}
            </Button>
            <Button type="submit" variant="highlight" loading={isSubmitting}>
              {t('changePassword')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** S-AUTH-08: delete the account with the password and the word DELETE. */
function DeleteAccountDialog({
  open,
  onOpenChange,
  afterDeletePath,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  afterDeletePath: string;
}) {
  const t = useTranslations('account');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const authApi = useAuthApi();
  const { endSession } = useAuth();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    password: z.string().min(1, ta('validation.required')),
    confirmation: z.literal('DELETE', { error: t('deleteConfirmInvalid') }),
  });
  type Values = z.input<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmation: '' as 'DELETE' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setFormError(null);
    try {
      await authApi.deleteAccount({ password, confirmation: 'DELETE' });
      markSignedOutOnPurpose();
      endSession();
      toast.success(t('deleted'));
      router.replace(afterDeletePath);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'AUTH_INVALID_CREDENTIALS') {
        form.setError('password', { message: errorMessage(error) });
      } else {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) form.reset();
        setFormError(null);
        onOpenChange(next);
      }}
    >
      <DialogContent closeLabel={tc('close')}>
        <DialogHeader>
          <DialogTitle>{t('deleteTitle')}</DialogTitle>
          <DialogDescription>
            {t('dangerText')} {t('deleteText')}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => void onSubmit(event)}
          className="mt-4 flex flex-col gap-4"
        >
          <FormAlert message={formError} />
          <FormField
            id="delete-password"
            label={t('deletePassword')}
            error={errors.password?.message}
          >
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
          <FormField
            id="delete-confirmation"
            label={t('deleteConfirmLabel')}
            error={errors.confirmation?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...form.register('confirmation')}
                autoComplete="off"
                autoCapitalize="characters"
              />
            )}
          </FormField>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
              }}
            >
              {tc('cancel')}
            </Button>
            <Button type="submit" variant="danger" loading={isSubmitting}>
              {t('deleteSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Password, sessions and (students only) account deletion (S-AUTH-07, 08,
 * T-AUTH-05). `signOut` is the app's own log out; after logging out
 * everywhere or deleting the account the user goes to `afterSignOutPath`.
 */
export function SecuritySection({
  signOut,
  afterSignOutPath,
  canDeleteAccount,
}: {
  signOut: () => Promise<void>;
  afterSignOutPath: string;
  canDeleteAccount: boolean;
}) {
  const t = useTranslations('account');
  const authApi = useAuthApi();
  const { endSession } = useAuth();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [leaving, setLeaving] = useState<'this' | 'all' | null>(null);

  const logOutAll = async () => {
    setLeaving('all');
    try {
      await authApi.logoutAll();
      markSignedOutOnPurpose();
      endSession();
      toast.success(t('loggedOutAll'));
      router.replace(afterSignOutPath);
    } catch (error) {
      toast.error(errorMessage(error));
      setLeaving(null);
    }
  };

  return (
    <>
      <FormSection id="password-title" title={t('passwordTitle')} description={t('passwordHint')}>
        <Button
          variant="outline"
          className="self-start"
          onClick={() => {
            setPasswordOpen(true);
          }}
        >
          <KeyRound aria-hidden="true" className="size-4" />
          {t('changePassword')}
        </Button>
      </FormSection>
      <FormSection id="logout-title" title={t('logOut')} description={t('logOutAllHint')}>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            loading={leaving === 'this'}
            disabled={leaving !== null}
            onClick={() => {
              setLeaving('this');
              void signOut();
            }}
          >
            <LogOut aria-hidden="true" className="size-4" />
            {t('logOut')}
          </Button>
          <Button
            variant="outline"
            loading={leaving === 'all'}
            disabled={leaving !== null}
            onClick={() => void logOutAll()}
          >
            {t('logOutAll')}
          </Button>
        </div>
      </FormSection>

      {canDeleteAccount ? (
        <FormSection id="danger-title" title={t('dangerTitle')} description={t('dangerText')}>
          <Button
            variant="outline"
            className="self-start text-danger"
            onClick={() => {
              setDeleteOpen(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {t('deleteAccount')}
          </Button>
        </FormSection>
      ) : null}

      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
      {canDeleteAccount ? (
        <DeleteAccountDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          afterDeletePath={afterSignOutPath}
        />
      ) : null}
    </>
  );
}
