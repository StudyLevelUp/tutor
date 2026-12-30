'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type TutorCourseDto, useCoursesApi, useStoreCourse } from '@/api/courses';
import { queryKeys } from '@/api/query-keys';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { FormAlert } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { FileText, Trash2, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  courseBody,
  courseSchema,
  courseValues,
  PPQ_MODES,
  type CourseValues,
} from '@/components/courses/course-form';
import { SectionCard } from '@/components/common/section-card';
import { BasicsFields, DetailsFields } from '@/components/courses/course-fields';
import { LessonPlayer } from '@/components/lessons/lesson-player';
import { ImageUploadField } from '@/components/uploads/image-upload-field';
import { VideoUploadPanel } from '@/components/uploads/video-upload-panel';
import { isLocked } from '@/lib/course-status';
import { FILE_RULES } from '@/lib/files';
import { useFileCheck } from '@/lib/use-file-message';
import { useLeaveWarning } from '@/lib/use-leave-warning';
import { useEditedCourse } from './course-frame';

/** The series question PDF (T-VID-08): upload, replace, remove. */
function QuestionDocument({ course, disabled }: { course: TutorCourseDto; disabled: boolean }) {
  const t = useTranslations('courseEditor.ppq');
  const tc = useTranslations('common');
  const coursesApi = useCoursesApi();
  const storeCourse = useStoreCourse();
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      storeCourse(await coursesApi.uploadQuestionDocument(course.id, file));
      toast.success(t('documentSaved'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      storeCourse(await coursesApi.removeQuestionDocument(course.id));
      toast.success(t('documentRemoved'));
      setConfirmRemove(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const document = course.questionDocument;
  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium">{t('document')}</p>
      {document ? (
        <div className="flex flex-wrap items-center gap-3 rounded-control border border-border px-3 py-2">
          <FileText aria-hidden="true" className="size-5 text-text-muted" />
          <a
            href={document.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 truncate text-text underline underline-offset-4 hover:no-underline"
          >
            {document.fileName}
          </a>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={busy && !confirmRemove}
            disabled={disabled || busy}
            onClick={() => input.current?.click()}
          >
            {t('documentReplace')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('documentRemove')}
            disabled={disabled || busy}
            onClick={() => {
              setConfirmRemove(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-5" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          loading={busy}
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          <Upload aria-hidden="true" className="size-5" />
          {t('documentAdd')}
        </Button>
      )}
      <p className="text-sm text-text-muted">{t('documentHint')}</p>
      <input
        ref={input}
        type="file"
        accept={FILE_RULES.pdf.accept}
        className="sr-only"
        tabIndex={-1}
        aria-label={document ? t('documentReplace') : t('documentAdd')}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          const problem = checkFile(file, 'pdf');
          if (problem) toast.error(problem);
          else void upload(file);
        }}
      />
      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={t('documentRemoveTitle')}
        confirmLabel={t('documentRemove')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  );
}

/** Course editor: details & media (T-CRS-02..05, T-PPQ-01, T-VID-08). */
export function CourseDetailsEditor() {
  const course = useEditedCourse();
  return <DetailsForm key={course.id} course={course} />;
}

function DetailsForm({ course }: { course: TutorCourseDto }) {
  const t = useTranslations('courseEditor');
  const tf = useTranslations('courses.form');
  const coursesApi = useCoursesApi();
  const queryClient = useQueryClient();
  const storeCourse = useStoreCourse();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const locked = isLocked(course.status);

  const form = useForm<CourseValues>({
    resolver: zodResolver(courseSchema(tf)),
    defaultValues: courseValues(course),
  });
  const { isSubmitting, isDirty } = form.formState;
  const ppqMode = useWatch({ control: form.control, name: 'ppqDisplayMode' });
  useLeaveWarning(isDirty);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const next = await coursesApi.update(course.id, courseBody(values));
      storeCourse(next);
      form.reset(courseValues(next));
      toast.success(t('saved'));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-6">
      <FormAlert message={formError} />
      <SectionCard id="basics-title" title={t('sections.basics')}>
        <BasicsFields form={form} disabled={locked} savedSubject={course.subject} />
      </SectionCard>
      <SectionCard id="details-title" title={t('sections.details')}>
        <DetailsFields form={form} disabled={locked} />
      </SectionCard>

      <SectionCard id="media-title" title={t('sections.media')} description={t('mediaHint')}>
        <div className="flex flex-col gap-2">
          <p className="font-medium">{t('thumbnail')}</p>
          <ImageUploadField
            hasImage={course.thumbnailUrl !== null}
            preview={
              <CourseThumbnail
                url={course.thumbnailUrl}
                subject={course.subject}
                sizes="240px"
                className="w-full shrink-0 rounded-control sm:w-60"
              />
            }
            aspect={16 / 9}
            outputWidth={1280}
            disabled={locked}
            labels={{
              add: t('thumbnailAdd'),
              change: t('thumbnailChange'),
              remove: t('thumbnailRemove'),
              removeConfirm: t('thumbnailRemoveConfirm'),
              hint: t('thumbnailHint'),
            }}
            onUpload={async (file) => {
              try {
                storeCourse(await coursesApi.uploadThumbnail(course.id, file));
                toast.success(t('thumbnailSaved'));
              } catch (error) {
                toast.error(errorMessage(error));
              }
            }}
            onRemove={async () => {
              try {
                storeCourse(await coursesApi.removeThumbnail(course.id));
                toast.success(t('thumbnailRemoved'));
                return true;
              } catch (error) {
                toast.error(errorMessage(error));
                return false;
              }
            }}
          />
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="font-medium">{t('previewVideo')}</p>
          <p className="text-sm text-text-muted">{t('previewVideoHint')}</p>
          <VideoUploadPanel
            video={course.previewVideo}
            storageKey={`course-preview:${course.id}`}
            disabled={locked}
            preview={
              course.previewVideo ? (
                <LessonPlayer videoId={course.previewVideo.id} label={t('previewVideo')} />
              ) : undefined
            }
            onAttach={async (videoId) => {
              try {
                await coursesApi.attachPreviewVideo(course.id, videoId);
                toast.success(t('previewUploaded'));
              } catch (error) {
                toast.error(errorMessage(error));
              }
              await queryClient.invalidateQueries({ queryKey: queryKeys.course(course.id) });
            }}
            onRemove={async () => {
              try {
                await coursesApi.removePreviewVideo(course.id);
                await queryClient.invalidateQueries({ queryKey: queryKeys.course(course.id) });
                toast.success(t('previewRemoved'));
                return true;
              } catch (error) {
                toast.error(errorMessage(error));
                return false;
              }
            }}
            onSettled={(video) => {
              if (video.status === 'READY') toast.success(t('previewReady'));
              void queryClient.invalidateQueries({ queryKey: queryKeys.course(course.id) });
            }}
          />
        </div>
      </SectionCard>

      <SectionCard id="ppq-title" title={t('ppq.title')} description={t('ppq.hint')}>
        <fieldset className="flex flex-col gap-2" disabled={locked}>
          <legend className="sr-only">{t('ppq.mode')}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {PPQ_MODES.map((mode) => (
              <label
                key={mode}
                className={cn(
                  'flex cursor-pointer flex-col gap-1 rounded-control border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                  ppqMode === mode
                    ? 'border-primary bg-primary-soft/60'
                    : 'border-border hover:bg-surface-muted',
                )}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    value={mode}
                    className="size-4 accent-primary"
                    {...form.register('ppqDisplayMode')}
                  />
                  {t(`ppq.modes.${mode}`)}
                </span>
                <span className="text-sm text-text-muted">{t(`ppq.modeHints.${mode}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {ppqMode !== 'ON_SCREEN' ? (
          <div className="border-t border-border pt-4">
            <QuestionDocument course={course} disabled={locked} />
          </div>
        ) : null}
      </SectionCard>

      {locked ? null : (
        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur md:mx-0 md:rounded-card md:border">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            {t('save')}
          </Button>
          <p role="status" className="text-sm text-text-muted">
            {isDirty ? t('unsaved') : t('allSaved')}
          </p>
        </div>
      )}
    </form>
  );
}
