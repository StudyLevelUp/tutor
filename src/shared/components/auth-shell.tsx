import { brand } from '@/config/brand';
import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LETTER_E, LogoMark } from '@/ui/components/logo';

/**
 * The sapphire side of the log in / password pages (desktop only): what the
 * tutor app is for, three facts and the brand sign-off.
 * Decorative apart from the facts.
 */
function BrandPanel() {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <aside
      aria-label={t('auth.tutorPanel.label')}
      className="relative isolate hidden overflow-hidden rounded-[20px] bg-[linear-gradient(160deg,#1c3aa9_0%,#162f8c_60%,#11266f_100%)] p-10 text-on-primary lg:flex lg:flex-col lg:justify-between xl:p-12"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 600 700"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 -z-10 size-full"
      >
        <path
          d="M-20 640C160 470 360 410 640 430"
          stroke="#FFFFFF"
          strokeOpacity=".09"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-20 700C180 520 380 470 640 490"
          stroke="#FFFFFF"
          strokeOpacity=".06"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-20 760C200 580 400 530 640 550"
          stroke="#C99A2E"
          strokeOpacity=".28"
          strokeWidth="2"
          fill="none"
        />
      </svg>

      <div className="flex flex-col gap-8">
        <LogoMark tone="inverted" className="size-11 self-start" />
        <p className="max-w-[16ch] text-4xl leading-[1.12] font-semibold tracking-[-0.03em] text-on-primary">
          {t('auth.tutorPanel.title')}
        </p>
        <ul className="flex flex-col gap-3.5">
          {(['point1', 'point2', 'point3'] as const).map((key) => (
            <li key={key} className="flex items-start gap-3 text-white/85">
              <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Check aria-hidden="true" className="size-3.5 text-white" strokeWidth={3} />
              </span>
              {t(`auth.tutorPanel.${key}`)}
            </li>
          ))}
        </ul>
      </div>

      <svg
        aria-hidden="true"
        viewBox="10 10 28 28"
        className="pointer-events-none absolute -right-16 -bottom-16 -z-10 h-[22rem] w-auto opacity-[0.07]"
      >
        <path
          d={LETTER_E}
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      <div className="mt-10 flex items-center justify-between gap-4 border-t border-white/15 pt-6 text-sm">
        <span className="font-semibold tracking-[-0.01em] text-white">{brand.name}.lk</span>
        <span className="text-white/70">
          {locale === 'en' ? brand.tagline.en : brand.tagline.si}
        </span>
      </div>
    </aside>
  );
}

/**
 * Log in / register / password pages: the form on the left, the sapphire
 * brand panel on the right (desktop). Phones get the form alone.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-10 md:px-6 md:py-14 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-10">
        <div className="flex flex-col justify-center">
          <div className="mx-auto flex w-full max-w-[25rem] flex-col gap-7">
            <div className="flex flex-col gap-2">
              <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] md:text-[2rem]">
                {title}
              </h1>
              {subtitle ? <p className="text-text-muted">{subtitle}</p> : null}
            </div>
            {children}
            {footer ? (
              <div className="border-t border-border pt-6 text-center text-text-muted">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
        <BrandPanel />
      </div>
    </div>
  );
}
