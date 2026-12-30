'use client';

import {
  type CourseInsightsDto,
  type QuizInsightsDto,
  useCourseInsights,
  useHardestQuestions,
  useLessonInsights,
} from '@/api/insights';
import { useQuizzes } from '@/api/quizzes';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { Flag, MessageSquare } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Section, StatBox, StatBoxes, TABLE_HEAD } from '@/components/common/section';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { routes } from '@/lib/routes';
import { cn } from '@/ui/lib/utils';
import { ScoreChart } from './score-chart';

function TableShell({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="relative overflow-x-auto rounded-card border border-border bg-surface">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

const th = 'px-5 py-3';
const td = 'px-5 py-3.5 tabular-nums';
const row = 'border-b border-border last:border-0';

type LessonRow = NonNullable<ReturnType<typeof useLessonInsights>['data']>['lessons'][number];

/** The required quiz first, then any quiz students have taken. */
function defaultQuiz(quizzes: QuizInsightsDto[]): string {
  return (
    quizzes.find((quiz) => quiz.isRequired)?.quizId ??
    quizzes.find((quiz) => quiz.attemptCount > 0)?.quizId ??
    quizzes[0]?.quizId ??
    ''
  );
}

function QuizSection({ courseId, insights }: { courseId: string; insights: CourseInsightsDto }) {
  const t = useTranslations('insights');
  const tc = useTranslations('common');
  const format = useFormatter();
  const quizzes = useQuizzes(courseId);
  const [chosen, setChosen] = useState(() => defaultQuiz(insights.quizzes));
  const quiz = insights.quizzes.find((item) => item.quizId === chosen);
  const passMark = quizzes.data?.find((item) => item.id === chosen)?.passMarkPercent ?? null;
  const hardest = useHardestQuestions(courseId, chosen);
  const percent = (value: number | null) =>
    value === null ? '–' : `${format.number(value, { maximumFractionDigits: 1 })}%`;

  if (insights.quizzes.length === 0) {
    return (
      <Section id="insights-quizzes-title" title={t('quizzes.title')}>
        <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
          {t('quizzes.none')}
        </p>
      </Section>
    );
  }

  return (
    <>
      <Section
        id="insights-scores-title"
        title={t('scores.title')}
        actions={
          insights.quizzes.length > 1 ? (
            <div className="min-w-0">
              <label htmlFor="insights-quiz" className="sr-only">
                {t('scores.chooseQuiz')}
              </label>
              <Select
                id="insights-quiz"
                value={chosen}
                onChange={(event) => {
                  setChosen(event.target.value);
                }}
                className="w-72 max-w-full"
              >
                {insights.quizzes.map((item) => (
                  <option key={item.quizId} value={item.quizId}>
                    {item.title}
                  </option>
                ))}
              </Select>
            </div>
          ) : undefined
        }
      >
        {quiz && quiz.attemptCount > 0 ? (
          <ScoreChart buckets={quiz.scoreDistribution} passMark={passMark} quizTitle={quiz.title} />
        ) : (
          <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
            {t('scores.noAttempts')}
          </p>
        )}
      </Section>
      <Section id="insights-quizzes-title" title={t('quizzes.title')}>
        <TableShell caption={t('quizzes.title')}>
          <thead className={TABLE_HEAD}>
            <tr>
              <th scope="col" className={th}>
                {t('quizzes.quiz')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('quizzes.attempts')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('quizzes.students')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('quizzes.average')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('quizzes.passRate')}
              </th>
            </tr>
          </thead>
          <tbody>
            {insights.quizzes.map((item) => (
              <tr key={item.quizId} className={row}>
                <th scope="row" className={`${td} font-semibold`}>
                  <Link
                    href={routes.quiz(courseId, item.quizId)}
                    className="underline-offset-4 hover:underline"
                  >
                    {item.title}
                  </Link>
                  <span className="block text-sm font-normal text-text-muted">
                    {item.isRequired
                      ? t('quizzes.required')
                      : item.lessonId
                        ? t('quizzes.practice')
                        : t('quizzes.optional')}
                    {item.status === 'DRAFT' ? `, ${t('quizzes.draft')}` : ''}
                  </span>
                </th>
                <td className={`${td} text-right`}>{format.number(item.attemptCount)}</td>
                <td className={`${td} text-right`}>
                  {t('quizzes.passedOf', {
                    passed: item.studentsPassed,
                    total: item.studentCount,
                  })}
                </td>
                <td className={`${td} text-right`}>{percent(item.averageScorePercent)}</td>
                <td className={`${td} text-right`}>{percent(item.passRatePercent)}</td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </Section>

      <Section
        id="insights-hardest-title"
        title={t('hardest.title')}
        description={t('hardest.hint')}
      >
        {hardest.isPending ? (
          <Skeleton className="h-24" />
        ) : hardest.isError ? (
          <ErrorState
            title={t('hardest.loadError')}
            action={<Button onClick={() => void hardest.refetch()}>{tc('retry')}</Button>}
          />
        ) : hardest.data.length === 0 ? (
          <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
            {t('hardest.empty')}
          </p>
        ) : (
          <TableShell caption={t('hardest.title')}>
            <thead className={TABLE_HEAD}>
              <tr>
                <th scope="col" className={th}>
                  {t('hardest.question')}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t('hardest.wrong')}
                </th>
                <th scope="col" className={th}>
                  {t('hardest.commonWrong')}
                </th>
                <th scope="col" className={th}>
                  <span className="sr-only">{t('hardest.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {hardest.data.map((question) => (
                <tr key={question.questionId} className={`${row} align-top`}>
                  <th scope="row" className={`${td} max-w-md font-normal`}>
                    <span className="line-clamp-2 break-words">
                      {question.questionText ??
                        (question.hasImage ? t('hardest.imageQuestion') : '–')}
                    </span>
                    {question.isArchived ? (
                      <span className="text-sm text-text-muted">{t('hardest.archived')}</span>
                    ) : null}
                  </th>
                  <td className={`${td} text-right`}>
                    <span className="font-semibold">
                      {format.number(question.wrongRatePercent, { maximumFractionDigits: 0 })}%
                    </span>
                    <span className="block text-sm whitespace-nowrap text-text-muted">
                      {t('hardest.ofAnswers', {
                        wrong: question.wrongCount,
                        total: question.answerCount,
                      })}
                    </span>
                  </td>
                  <td className={`${td} text-sm`}>
                    {question.mostCommonWrongOption
                      ? t('hardest.picked', {
                          label: question.mostCommonWrongOption.label,
                          text: question.mostCommonWrongOption.optionText ?? '',
                          count: question.mostCommonWrongOption.pickCount,
                        })
                      : '–'}
                  </td>
                  <td className={`${td} text-right`}>
                    {question.isArchived ? null : (
                      <Link
                        href={`${routes.quiz(courseId, question.quizId)}?question=${question.questionId}`}
                        className="inline-flex min-h-11 items-center gap-1 text-text underline underline-offset-4 hover:no-underline"
                      >
                        {t('hardest.edit')}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Section>
    </>
  );
}

const LESSONS_SHOWN = 8;
const FEW_VIEWS = 10;

/** The lesson fewest students finish, once enough opened it and a third or more gave up. */
function whereStudentsStop(lessons: LessonRow[]): string | null {
  const worst = lessons
    .filter((lesson) => lesson.viewCount >= FEW_VIEWS)
    .reduce<LessonRow | null>(
      (low, lesson) =>
        low === null || lesson.completionRatePercent < low.completionRatePercent ? lesson : low,
      null,
    );
  return worst && worst.completionRatePercent <= 67 ? worst.lessonId : null;
}

function LessonSection({ courseId }: { courseId: string }) {
  const t = useTranslations('insights.lessons');
  const tc = useTranslations('common');
  const format = useFormatter();
  const lessons = useLessonInsights(courseId);
  const [showAll, setShowAll] = useState(false);
  const list = lessons.data?.lessons ?? [];
  const stuckId = whereStudentsStop(list);
  // Never hide the marked lesson behind "Show all".
  const short = Math.max(
    LESSONS_SHOWN,
    list.findIndex((lesson) => lesson.lessonId === stuckId) + 1,
  );
  const shown = showAll ? list : list.slice(0, short);
  return (
    <Section id="insights-lessons-title" title={t('title')} description={t('hint')}>
      {lessons.isPending ? (
        <Skeleton className="h-32" />
      ) : lessons.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void lessons.refetch()}>{tc('retry')}</Button>}
        />
      ) : lessons.data.lessons.length === 0 ? (
        <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
          {t('empty')}
        </p>
      ) : (
        <TableShell caption={t('title')}>
          <thead className={TABLE_HEAD}>
            <tr>
              <th scope="col" className={th}>
                {t('lesson')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('views')}
              </th>
              <th scope="col" className={`${th} text-right`}>
                {t('completions')}
              </th>
              <th scope="col" className={th}>
                {t('rate')}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((lesson) => (
              <tr
                key={lesson.lessonId}
                className={cn(row, lesson.lessonId === stuckId && 'bg-highlight')}
              >
                <th scope="row" className={`${td} font-normal`}>
                  <Link
                    href={routes.lesson(courseId, lesson.lessonId)}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {lesson.title}
                  </Link>
                  <span
                    className={cn(
                      'block text-[0.8125rem]',
                      lesson.lessonId !== stuckId && 'text-text-muted',
                    )}
                  >
                    {lesson.lessonId === stuckId
                      ? t('stopHere')
                      : `${lesson.unitTitle} › ${lesson.subunitTitle}`}
                  </span>
                </th>
                <td className={`${td} text-right`}>{format.number(lesson.viewCount)}</td>
                <td className={`${td} text-right`}>{format.number(lesson.completionCount)}</td>
                <td className={td}>
                  <span className="flex items-center gap-3 font-semibold">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-1.5 w-24 overflow-hidden rounded-full xl:w-40',
                        lesson.lessonId === stuckId ? 'bg-surface' : 'bg-track',
                      )}
                    >
                      <span
                        className="block h-full rounded-full bg-chart"
                        style={{ width: `${String(Math.min(100, lesson.completionRatePercent))}%` }}
                      />
                    </span>
                    {format.number(lesson.completionRatePercent, { maximumFractionDigits: 0 })}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
      {list.length > short ? (
        <Button
          variant="link"
          className="self-start text-sm"
          aria-expanded={showAll}
          onClick={() => {
            setShowAll(!showAll);
          }}
        >
          {showAll ? t('showLess') : t('showAll', { count: list.length })}
        </Button>
      ) : null}
    </Section>
  );
}

/** Course insights (T-INS-02..05). */
export function CourseInsights() {
  const t = useTranslations('insights');
  const tc = useTranslations('common');
  const format = useFormatter();
  const course = useEditedCourse();
  const insights = useCourseInsights(course.id, { fresh: true });

  if (insights.isPending) {
    return (
      <div
        role="status"
        aria-label={tc('loading')}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-card" />
        ))}
      </div>
    );
  }
  if (insights.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void insights.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  const data = insights.data;
  const required = data.quizzes.find((quiz) => quiz.isRequired);
  const neverPublished = course.publishedAt === null;

  return (
    <div className="flex flex-col gap-9">
      {neverPublished && data.enrolments.total === 0 ? (
        <EmptyState title={t('notYetTitle')} description={t('notYetText')} />
      ) : null}
      <StatBoxes>
        <StatBox
          label={t('stats.enrolled')}
          value={format.number(data.enrolments.active)}
          note={t('stats.enrolledDetail', { total: data.enrolments.total })}
        />
        <StatBox
          label={t('stats.completed')}
          value={format.number(data.enrolments.completed)}
          note={t('stats.completedDetail', {
            percent: format.number(data.enrolments.completionRatePercent, {
              maximumFractionDigits: 0,
            }),
          })}
        />
        <StatBox
          label={t('stats.rating')}
          value={
            data.rating.count
              ? format.number(data.rating.average, { maximumFractionDigits: 1 })
              : '–'
          }
          note={t('stats.ratingDetail', { count: data.rating.count })}
        />
        <StatBox
          label={t('stats.passRate')}
          value={
            required?.passRatePercent != null
              ? `${format.number(required.passRatePercent, { maximumFractionDigits: 0 })}%`
              : '–'
          }
          note={
            required ? t('stats.passRateDetail', { quiz: required.title }) : t('stats.noRequired')
          }
        />
      </StatBoxes>

      {data.unrepliedReviewCount > 0 || data.openReportCount > 0 ? (
        <div className="-mt-5 flex flex-wrap gap-3">
          {data.unrepliedReviewCount > 0 ? (
            <Button asChild variant="outline">
              <Link href={routes.reviews(course.id)}>
                <MessageSquare aria-hidden="true" className="size-4" />
                {t('unreplied', { count: data.unrepliedReviewCount })}
              </Link>
            </Button>
          ) : null}
          {data.openReportCount > 0 ? (
            <Button asChild variant="outline">
              <Link href={routes.reports(course.id)}>
                <Flag aria-hidden="true" className="size-4" />
                {t('openReports', { count: data.openReportCount })}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}

      <LessonSection courseId={course.id} />
      <QuizSection courseId={course.id} insights={data} />
    </div>
  );
}
