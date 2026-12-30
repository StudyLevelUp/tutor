'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/api/auth';
import { useSubjects } from '@/api/catalog';
import { type TutorProfileDto, useProfileApi, useTutorProfile } from '@/api/profile';
import { queryKeys } from '@/api/query-keys';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { isEmail } from '@/shared/lib/contact';
import { subjectName } from '@/shared/lib/format';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Checkbox, Input, Label, Select, Textarea } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Eye, Plus, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { OnboardingChecklist } from '@/components/dashboard/onboarding-checklist';
import { FormSection, SaveBar } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { ImageUploadField } from '@/components/uploads/image-upload-field';
import { routes } from '@/lib/routes';
import { useLeaveWarning } from '@/lib/use-leave-warning';

const MAX_BIO = 1500;
const MAX_EXPERIENCE = 3000;
const MAX_LINKS = 5;
const PLATFORMS = ['WEBSITE', 'FACEBOOK', 'YOUTUBE', 'LINKEDIN', 'OTHER'] as const;

function Counter({ length, max }: { length: number; max: number }) {
  const t = useTranslations('tutorProfile');
  return (
    <span className={cn('shrink-0 tabular-nums', length > max ? 'text-danger' : 'text-text-muted')}>
      {t('counter', { count: length, max })}
    </span>
  );
}

/** The hint under a long text field, with how much is written at the right. */
function HintWithCounter({ hint, length, max }: { hint?: string; length: number; max: number }) {
  return (
    <span className="flex justify-between gap-4">
      <span>{hint}</span>
      <Counter length={length} max={max} />
    </span>
  );
}

/** T-PRO-02: square photo, cropped before upload. */
function PhotoCard({ profile }: { profile: TutorProfileDto }) {
  const t = useTranslations('tutorProfile');
  const profileApi = useProfileApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const store = (next: TutorProfileDto) => {
    queryClient.setQueryData(queryKeys.profile, next);
    void queryClient.invalidateQueries({ queryKey: queryKeys.publicPreview });
  };

  return (
    <section
      aria-label={t('photoTitle')}
      className="rounded-card border border-border bg-surface p-5 md:p-6"
    >
      <ImageUploadField
        hasImage={profile.photoUrl !== null}
        preview={<TutorAvatar name={profile.displayName} photoUrl={profile.photoUrl} size="lg" />}
        heading={
          <>
            <p className="text-xl font-semibold tracking-[-0.02em]">{profile.displayName}</p>
            {profile.approvalStatus === 'APPROVED' ? (
              <p className="flex items-center gap-2 text-sm font-medium">
                <BadgeCheck aria-hidden="true" className="size-4 text-success" />
                {t('approved')}
              </p>
            ) : null}
          </>
        }
        aspect={1}
        outputWidth={600}
        round
        labels={{
          add: t('photoAdd'),
          change: t('photoChange'),
          remove: t('photoRemove'),
          removeConfirm: t('photoRemoveConfirm'),
          hint: t('photoHint'),
        }}
        onUpload={async (file) => {
          try {
            store(await profileApi.uploadPhoto(file));
            toast.success(t('photoSaved'));
          } catch (error) {
            toast.error(errorMessage(error));
          }
        }}
        onRemove={async () => {
          try {
            store(await profileApi.removePhoto());
            toast.success(t('photoRemoved'));
            return true;
          } catch (error) {
            toast.error(errorMessage(error));
            return false;
          }
        }}
      />
    </section>
  );
}

/** T-PRO-01, 03, 05: details students see on the public profile. */
function DetailsForm({ profile }: { profile: TutorProfileDto }) {
  const t = useTranslations('tutorProfile');
  const ta = useTranslations('auth');
  const locale = useLocale();
  const profileApi = useProfileApi();
  const { updateUser, user } = useAuth();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const subjects = useSubjects();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    fullName: z.string().trim().min(2, ta('validation.name')).max(120, ta('validation.name')),
    displayName: z
      .string()
      .trim()
      .min(2, t('displayNameRequired'))
      .max(80, t('displayNameTooLong')),
    bio: z.string().max(MAX_BIO, t('tooLong', { max: MAX_BIO })),
    subjectIds: z.array(z.number()),
    teachingExperienceYears: z
      .string()
      .refine(
        (value) => value === '' || (/^\d+$/.test(value) && Number(value) <= 70),
        t('yearsInvalid'),
      ),
    teachingExperience: z.string().max(MAX_EXPERIENCE, t('tooLong', { max: MAX_EXPERIENCE })),
    contactEmail: z
      .string()
      .trim()
      .refine((value) => value === '' || isEmail(value), ta('validation.email')),
    socialLinks: z.array(
      z.object({
        platform: z.enum(PLATFORMS),
        url: z
          .string()
          .trim()
          .max(500)
          .refine((value) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(value), t('urlInvalid')),
      }),
    ),
  });
  type Values = z.infer<typeof schema>;
  const defaults = (source: TutorProfileDto): Values => ({
    fullName: source.fullName,
    displayName: source.displayName,
    bio: source.bio ?? '',
    subjectIds: source.subjects.map((subject) => subject.id),
    teachingExperienceYears:
      source.teachingExperienceYears === null ? '' : String(source.teachingExperienceYears),
    teachingExperience: source.teachingExperience ?? '',
    contactEmail: source.contactEmail ?? '',
    socialLinks: source.socialLinks.map((link) => ({ platform: link.platform, url: link.url })),
  });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults(profile) });
  const { errors, isSubmitting, isDirty } = form.formState;
  const links = useFieldArray({ control: form.control, name: 'socialLinks' });
  const bio = useWatch({ control: form.control, name: 'bio' });
  const experience = useWatch({ control: form.control, name: 'teachingExperience' });
  const subjectIds = useWatch({ control: form.control, name: 'subjectIds' });
  useLeaveWarning(isDirty);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const next = await profileApi.update({
        fullName: values.fullName,
        displayName: values.displayName,
        bio: values.bio.trim() || null,
        subjectIds: values.subjectIds,
        teachingExperienceYears:
          values.teachingExperienceYears === '' ? null : Number(values.teachingExperienceYears),
        teachingExperience: values.teachingExperience.trim() || null,
        contactEmail: values.contactEmail || null,
        socialLinks: values.socialLinks,
      });
      queryClient.setQueryData(queryKeys.profile, next);
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicPreview });
      if (user) updateUser({ ...user, fullName: next.fullName, displayName: next.displayName });
      form.reset(defaults(next));
      toast.success(t('saved'));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-7"
      aria-labelledby="details-title"
    >
      <FormSection id="details-title" title={t('detailsTitle')} description={t('detailsHint')}>
        <FormAlert message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="fullName"
            label={t('fullName')}
            hint={t('fullNameHint')}
            error={errors.fullName?.message}
          >
            {(field) => <Input {...field} {...form.register('fullName')} autoComplete="name" />}
          </FormField>
          <FormField
            id="displayName"
            label={t('displayName')}
            hint={t('displayNameHint')}
            error={errors.displayName?.message}
          >
            {(field) => <Input {...field} {...form.register('displayName')} />}
          </FormField>
        </div>
        <FormField
          id="bio"
          label={t('bio')}
          hint={<HintWithCounter hint={t('bioHint')} length={bio.length} max={MAX_BIO} />}
          error={errors.bio?.message}
        >
          {(field) => <Textarea {...field} {...form.register('bio')} rows={5} />}
        </FormField>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{t('subjects')}</legend>
          {subjects.isPending ? (
            <Skeleton className="h-11 w-full" />
          ) : (
            <div className="flex flex-wrap gap-2">
              {subjects.data?.map((subject) => {
                const checked = subjectIds.includes(subject.id);
                return (
                  <label
                    key={subject.id}
                    className={cn(
                      'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border bg-surface px-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                      checked
                        ? 'border-text font-medium'
                        : 'border-border-strong hover:bg-surface-muted',
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onChange={() => {
                        form.setValue(
                          'subjectIds',
                          checked
                            ? subjectIds.filter((id) => id !== subject.id)
                            : [...subjectIds, subject.id],
                          { shouldDirty: true },
                        );
                      }}
                    />
                    {subjectName(subject, locale)}
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>
      </FormSection>

      <FormSection
        id="experience-title"
        title={t('experienceTitle')}
        description={t('experienceHint')}
      >
        <FormField
          id="teachingExperienceYears"
          label={t('years')}
          error={errors.teachingExperienceYears?.message}
          className="sm:max-w-48"
        >
          {(field) => (
            <Input
              {...field}
              {...form.register('teachingExperienceYears')}
              inputMode="numeric"
              maxLength={2}
            />
          )}
        </FormField>
        <FormField
          id="teachingExperience"
          label={t('experience')}
          hint={<HintWithCounter length={experience.length} max={MAX_EXPERIENCE} />}
          error={errors.teachingExperience?.message}
        >
          {(field) => <Textarea {...field} {...form.register('teachingExperience')} rows={4} />}
        </FormField>
      </FormSection>

      <FormSection id="contact-title" title={t('contactTitle')} description={t('contactEmailHint')}>
        <FormField id="contactEmail" label={t('contactEmail')} error={errors.contactEmail?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('contactEmail')}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
            />
          )}
        </FormField>
        <div className="flex flex-col gap-3">
          <Label asChild>
            <span>{t('links')}</span>
          </Label>
          {links.fields.length === 0 ? <p className="text-text-muted">{t('noLinks')}</p> : null}
          <ul className="flex flex-col gap-3">
            {links.fields.map((link, index) => (
              <li key={link.id} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <Select
                  aria-label={t('linkPlatform', { number: index + 1 })}
                  className="sm:w-44"
                  {...form.register(`socialLinks.${index}.platform`)}
                >
                  {PLATFORMS.map((platform) => (
                    <option key={platform} value={platform}>
                      {t(`platform.${platform}`)}
                    </option>
                  ))}
                </Select>
                <div className="flex flex-1 flex-col gap-1">
                  <Input
                    aria-label={t('linkUrl', { number: index + 1 })}
                    aria-invalid={errors.socialLinks?.[index]?.url ? true : undefined}
                    placeholder="https://"
                    type="url"
                    autoCapitalize="none"
                    {...form.register(`socialLinks.${index}.url`)}
                  />
                  {errors.socialLinks?.[index]?.url ? (
                    <p className="text-sm text-danger">{errors.socialLinks[index].url.message}</p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('linkRemove', { number: index + 1 })}
                  onClick={() => {
                    links.remove(index);
                  }}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
          {links.fields.length < MAX_LINKS ? (
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() => {
                links.append({ platform: 'WEBSITE', url: '' });
              }}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t('linkAdd')}
            </Button>
          ) : null}
        </div>
      </FormSection>

      <SaveBar status={isDirty ? t('unsaved') : t('allSaved')}>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          {t('save')}
        </Button>
      </SaveBar>
    </form>
  );
}

/** Profile (T-PRO-01..05), with the onboarding checklist after accepting the invite. */
export function ProfileSettings({ welcome }: { welcome: boolean }) {
  const t = useTranslations('tutorProfile');
  const tc = useTranslations('common');
  const profile = useTutorProfile();

  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button asChild variant="outline">
            <Link href={routes.profilePreview}>
              <Eye aria-hidden="true" className="size-5" />
              {t('preview')}
            </Link>
          </Button>
        }
      />
      {welcome ? <OnboardingChecklist /> : null}
      {profile.isPending ? (
        <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
          <Skeleton className="h-36 rounded-card" />
          <Skeleton className="h-96 rounded-card" />
        </div>
      ) : profile.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void profile.refetch()}>{tc('retry')}</Button>}
        />
      ) : (
        <>
          <PhotoCard profile={profile.data} />
          <DetailsForm key={profile.data.id} profile={profile.data} />
        </>
      )}
    </PageContainer>
  );
}
