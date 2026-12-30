'use client';

import { useAuth } from '@/api/auth';
import { useTutorProfile } from '@/api/profile';
import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { displayName } from '@/shared/lib/user';
import { brand } from '@/config/brand';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Logo } from '@/ui/components/logo';
import { Sheet, SheetContent, SheetTitle } from '@/ui/components/sheet';
import { cn } from '@/ui/lib/utils';
import { useTutorCourses } from '@/api/courses';
import {
  BookOpen,
  ChevronsUpDown,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { useSignOut } from '@/components/auth/use-sign-out';
import { LanguageRow } from '@/components/language-switcher';
import { isFullScreenPath, routes } from '@/lib/routes';
import { Breadcrumbs } from './breadcrumbs';

interface NavItem {
  href: string;
  label: 'dashboard' | 'courses' | 'profile' | 'qualifications' | 'settings';
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { href: routes.dashboard, label: 'dashboard', icon: LayoutDashboard },
  { href: routes.courses, label: 'courses', icon: BookOpen },
  { href: routes.profile, label: 'profile', icon: UserRound },
  { href: routes.qualifications, label: 'qualifications', icon: GraduationCap },
  { href: routes.settings, label: 'settings', icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Logo with the small "Tutor" tag, linking to the dashboard. */
function BrandLink({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('shell');
  return (
    <Link
      href={routes.dashboard}
      onClick={onNavigate}
      aria-label={brand.apps.tutor}
      className="flex min-h-11 items-center gap-2 rounded-control"
    >
      <Logo name={brand.name} className="[&>span]:text-lg [&>svg]:size-8" />
      <span className="rounded-chip border border-border-strong px-2 py-px text-[0.8125rem] font-medium text-text">
        {t('tutorBadge')}
      </span>
    </Link>
  );
}

/** Links at the foot of the side menu. */
const FOOT_ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-base text-text-muted transition-colors hover:bg-surface-muted hover:text-text md:text-sm';

/** Rows of the account menu: the same text, icons and height as the side menu. */
const MENU_ROW =
  'min-h-11 gap-3 rounded-control px-2.5 text-base text-text-muted focus:bg-surface-muted focus:text-text md:min-h-11 md:text-sm [&_svg]:size-[1.125rem] [&_svg]:shrink-0 [&_svg]:text-current';

/** Sidebar content, shared by the desktop column and the phone drawer. */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('shell');
  const pathname = usePathname();
  const courses = useTutorCourses();
  const courseCount = courses.data?.length;
  return (
    <div className="flex h-full flex-col px-4 pt-6 pb-5">
      <div className="px-3 pb-4">
        <BrandLink onNavigate={onNavigate} />
      </div>
      <nav aria-label={t('mainNav')} className="flex-1">
        <ul className="flex flex-col gap-0.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-control px-3 transition-colors md:text-sm',
                    active
                      ? 'bg-highlight font-semibold text-text lg:bg-surface lg:ring-1 lg:ring-border'
                      : 'text-text-muted hover:bg-surface-muted hover:text-text',
                  )}
                >
                  <Icon aria-hidden="true" className="size-[1.125rem]" />
                  <span className="flex-1">{t(`nav.${item.label}`)}</span>
                  {item.label === 'courses' && courseCount ? (
                    <span className="text-xs font-normal tabular-nums">{courseCount}</span>
                  ) : null}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="hidden size-2 rounded-full bg-highlight ring-1 ring-text lg:block"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex flex-col gap-0.5">
        <Link href={routes.profilePreview} onClick={onNavigate} className={FOOT_ROW}>
          <ExternalLink aria-hidden="true" className="size-[1.125rem]" />
          {t('publicProfile')}
        </Link>
        <FeedbackDialog
          trigger={(open) => (
            <button type="button" onClick={open} className={FOOT_ROW}>
              <MessageSquare aria-hidden="true" className="size-[1.125rem]" />
              {t('feedback')}
            </button>
          )}
        />
        <LanguageRow />
        <div className="mt-2 border-t border-border pt-2">
          <AccountMenu variant="sidebar" onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  );
}

/**
 * The account menu: Profile, public profile, Settings, Log out. In the side
 * menu it opens from the name row; on phones from the avatar in the top bar.
 */
function AccountMenu({
  variant,
  onNavigate,
}: {
  variant: 'sidebar' | 'avatar';
  onNavigate?: () => void;
}) {
  const t = useTranslations('shell');
  const tn = useTranslations('nav');
  const { user } = useAuth();
  const signOut = useSignOut();
  // The profile query is the one the photo upload updates, so a new photo shows here at once.
  const profile = useTutorProfile();
  const name = displayName(user);
  const contact = user?.email ?? user?.phone ?? null;
  const photo = profile.data?.photoUrl ?? null;
  const go = () => onNavigate?.();
  return (
    <DropdownMenu>
      {variant === 'sidebar' ? (
        <DropdownMenuTrigger
          aria-label={tn('account')}
          className="flex min-h-12 w-full items-center gap-2.5 rounded-control px-2 text-left transition-colors hover:bg-surface-muted data-[state=open]:bg-surface-muted"
        >
          <TutorAvatar name={name} photoUrl={photo} size="xs" />
          {/* The short name students see; the full name and email are in the menu. */}
          <span className="min-w-0 flex-1 truncate text-base font-medium md:text-sm">
            {profile.data?.displayName ?? name}
          </span>
          <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger
          aria-label={tn('account')}
          className="inline-flex shrink-0 rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-border-strong"
        >
          <TutorAvatar name={name} photoUrl={photo} size="xs" />
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent
        side={variant === 'sidebar' ? 'top' : 'bottom'}
        align={variant === 'sidebar' ? 'start' : 'end'}
        className={cn(
          'p-1.5 shadow-none',
          // As wide as the row it opens from, so it reads as part of the side menu.
          variant === 'sidebar' ? 'w-(--radix-dropdown-menu-trigger-width)' : 'w-64',
        )}
      >
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2.5 py-2 font-normal">
          <span className="text-sm font-semibold break-words text-text">{name}</span>
          {contact ? <span className="text-xs break-all text-text-muted">{contact}</span> : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={MENU_ROW}>
          <Link href={routes.profile} onClick={go}>
            <UserRound aria-hidden="true" />
            {t('nav.profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={MENU_ROW}>
          <Link href={routes.profilePreview} onClick={go}>
            <ExternalLink aria-hidden="true" />
            {t('publicProfile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={MENU_ROW}>
          <Link href={routes.settings} onClick={go}>
            <Settings aria-hidden="true" />
            {t('nav.settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={MENU_ROW} onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {tn('logOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** T-AUTH-06: shown on every page until the team approves the tutor. */
function PendingApprovalBanner() {
  const t = useTranslations('shell');
  const { user } = useAuth();
  if (user?.tutorStatus !== 'PENDING') return null;
  return (
    <div
      role="status"
      className="flex items-start gap-3 border-b border-warning/30 bg-warning-soft px-4 py-3 text-warning md:px-8"
    >
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <p>{t('pendingApproval')}</p>
    </div>
  );
}

/**
 * Tutor App layout (§7.3): a left side menu on desktop (with the account row
 * at its foot), a slim top bar with the breadcrumb, and on phones a top bar
 * with the menu button, logo and account avatar, the side menu in a drawer.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations('shell');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (isFullScreenPath(pathname)) {
    return (
      <>
        <PendingApprovalBanner />
        <main id="main" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
      </>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {tc('skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 lg:block">
        <SidebarNav />
      </aside>
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent closeLabel={tc('close')}>
          <SheetTitle className="sr-only">{t('mainNav')}</SheetTitle>
          <SidebarNav
            onNavigate={() => {
              setDrawerOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phones: menu, logo, account. Desktop: the breadcrumb, on pages inside another page. */}
        <header
          className={cn(
            'sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-border bg-surface px-2 md:px-8 lg:static lg:mx-auto lg:mt-6 lg:min-h-0 lg:w-full lg:max-w-[71rem] lg:border-0 lg:bg-transparent',
            // Desktop: only pages inside another page say where they are; a course has its own way back.
            (pathname.split('/').filter(Boolean).length < 2 || /^\/courses\/\d/.test(pathname)) &&
              'lg:hidden',
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={t('openMenu')}
            aria-expanded={drawerOpen}
            onClick={() => {
              setDrawerOpen(true);
            }}
          >
            <Menu aria-hidden="true" className="size-6" />
          </Button>
          <div className="lg:hidden">
            <BrandLink />
          </div>
          <Breadcrumbs className="hidden min-w-0 flex-1 lg:block" />
          <div className="ml-auto pr-2 lg:hidden">
            <AccountMenu variant="avatar" />
          </div>
        </header>
        <PendingApprovalBanner />
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
