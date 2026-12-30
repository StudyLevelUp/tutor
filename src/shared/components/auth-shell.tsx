import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/** A lesson frame: the path of a projectile, its velocity split into two parts. */
function LessonDrawing() {
  return (
    <svg viewBox="40 40 570 285" aria-hidden="true" className="w-full max-w-[36rem]">
      <g fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round">
        <path d="M70 285H580M70 285V60" stroke="#8F8F86" />
        <path d="M70 285Q300 -40 530 285" strokeDasharray="7 9" />
        <path d="M70 285H150V172" stroke="#C9C9C0" strokeDasharray="3 7" />
        <path
          d="M70 285L150 172M150 172l-4 17M150 172l-16 7"
          stroke="var(--color-highlight)"
          strokeWidth="4"
        />
        <path d="M104 285a34 34 0 0 0-14-28" />
      </g>
      <circle cx="300" cy="122" r="9" fill="var(--color-highlight)" />
      <g fill="#FFFFFF" fontSize="17">
        <text x="134" y="158">
          u
        </text>
        <text x="112" y="270">
          θ
        </text>
        <text x="84" y="311">
          u cos θ
        </text>
        <text x="160" y="236">
          u sin θ
        </text>
        <text x="300" y="315" textAnchor="middle">
          Range R
        </text>
        <text x="372" y="70" fontSize="24">
          R = u² sin 2θ / g
        </text>
      </g>
    </svg>
  );
}

/** The dark side of the signed-out pages (desktop only): a lesson, and what the app is for. */
export function BrandPanel() {
  const t = useTranslations('auth.tutorPanel');
  return (
    <aside
      aria-label={t('label')}
      className="hidden flex-col items-center justify-center gap-12 bg-stage p-12 text-on-primary lg:flex"
    >
      <LessonDrawing />
      <div className="flex w-full max-w-[36rem] flex-col gap-4">
        <p className="text-2xl leading-snug font-semibold tracking-[-0.02em]">{t('title')}</p>
        <ul className="flex flex-col gap-2 text-ui text-white/80">
          {(['point1', 'point2', 'point3'] as const).map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/** Log in, invitation and password pages: a title and the form. */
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
    <div className="m-auto flex w-full max-w-[25rem] flex-col gap-7 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-[1.75rem] leading-tight tracking-[-0.03em] md:text-[2.125rem]">
          {title}
        </h1>
        {subtitle ? <p className="text-text-muted">{subtitle}</p> : null}
      </div>
      {children}
      {footer ? <div className="text-sm text-text-muted">{footer}</div> : null}
    </div>
  );
}
