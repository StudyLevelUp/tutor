'use client';

import { useAuth } from '@/api/auth';
import { useCatalogApi } from '@/api/catalog';
import { Badge } from '@/ui/components/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/ui/components/card';
import { Skeleton } from '@/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { env } from '@/env';

/** Words that break when Sinhala conjuncts (ZWJ) or line height are wrong. */
const SINHALA_SAMPLES = ['ශ්‍රී ලංකාව', 'ප්‍රශ්න පත්‍රය', 'ක්‍රියාකාරකම්', 'විද්‍යාව', 'ගණිතය'];

export function SystemCheck() {
  const t = useTranslations('system');
  const catalogApi = useCatalogApi();
  const { status, user } = useAuth();

  const health = useQuery({
    queryKey: ['system', 'health'],
    queryFn: async () => {
      const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/health`);
      return (await res.json()) as { status: string; details?: { database?: { status: string } } };
    },
  });

  const courses = useQuery({
    queryKey: ['system', 'courses'],
    queryFn: () => catalogApi.searchCourses(),
  });

  return (
    <main id="main" className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">{t('title')}</h1>
        <LanguageSwitcher />
      </div>
      <p className="text-text-muted">{t('description')}</p>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <Row label={t('api')}>
            {health.isPending ? (
              <Skeleton className="h-6 w-28" />
            ) : (
              <Badge tone={health.data?.status === 'ok' ? 'success' : 'danger'}>
                {health.data?.status === 'ok' ? t('apiUp') : t('apiDown')}
              </Badge>
            )}
          </Row>
          <Row label={t('database')}>
            {health.isPending ? (
              <Skeleton className="h-6 w-28" />
            ) : (
              <Badge tone={health.data?.details?.database?.status === 'up' ? 'success' : 'danger'}>
                {health.data?.details?.database?.status === 'up' ? t('apiUp') : t('apiDown')}
              </Badge>
            )}
          </Row>
          <Row label={t('courses')}>
            {courses.isPending ? (
              <Skeleton className="h-6 w-12" />
            ) : (
              <span className="font-semibold">
                {courses.data?.meta.total ?? courses.data?.items.length ?? '–'}
              </span>
            )}
          </Row>
          <Row label={t('session')}>
            {status === 'restoring' ? (
              <Skeleton className="h-6 w-28" />
            ) : (
              <span>{user ? t('signedInAs', { role: user.role }) : t('signedOut')}</span>
            )}
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('sinhalaTest')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul lang="si" className="flex flex-col gap-1 text-xl">
            {SINHALA_SAMPLES.map((sample) => (
              <li key={sample}>{sample}</li>
            ))}
          </ul>
          {courses.data?.items.map((course) => (
            <p key={course.id} lang="si" className="mt-2 text-text-muted">
              {course.title}
            </p>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <span className="text-text-muted">{label}</span>
      {children}
    </div>
  );
}
