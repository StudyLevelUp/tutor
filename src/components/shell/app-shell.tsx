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
import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Settings,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { useSignOut } from '@/components/auth/use-sign-out';
import { LanguageSwitcher } from '@/components/language-switcher';
import { routes } from '@/lib/routes';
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

/** Sidebar content, shared by the desktop column and the phone drawer. */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('shell');
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link
        href={routes.dashboard}
        onClick={onNavigate}
        className="flex min-h-11 items-center gap-2 rounded-control px-2"
      >
        <Logo name={brand.name} />
        <span className="rounded-chip border border-border px-1.5 py-px text-xs font-medium text-text-muted">
          {t('tutorBadge')}
        </span>
      </Link>
      <nav aria-label={t('mainNav')} className="flex-1">
        <ul className="flex flex-col gap-1">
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
                    'flex min-h-11 items-center gap-3 rounded-control px-3 font-medium transition-colors md:min-h-10 md:text-ui',
                    active
                      ? 'bg-primary-soft text-primary-hover'
                      : 'text-text-muted hover:bg-surface-muted hover:text-text',
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {t(`nav.${item.label}`)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <FeedbackDialog
          trigger={(open) => (
            <Button variant="ghost" className="justify-start text-text-muted" onClick={open}>
              <MessageSquareHeart aria-hidden="true" className="size-5" />
              {t('feedback')}
            </Button>
          )}
        />
        <LanguageSwitcher className="self-start" />
      </div>
    </div>
  );
}

function AccountMenu() {
  const t = useTranslations('shell');
  const tn = useTranslations('nav');
  const { user } = useAuth();
  const signOut = useSignOut();
  // The profile query is the one the photo upload updates, so a new photo shows here at once.
  const profile = useTutorProfile();
  const name = displayName(user);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tn('account')}
        className="inline-flex shrink-0 rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-primary-soft"
      >
        <TutorAvatar name={name} photoUrl={profile.data?.photoUrl ?? null} size="sm" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {name ? <DropdownMenuLabel>{tn('signedInAs', { name })}</DropdownMenuLabel> : null}
        <DropdownMenuItem asChild>
          <Link href={routes.profile}>
            <UserRound aria-hidden="true" />
            {t('nav.profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={routes.settings}>
            <Settings aria-hidden="true" />
            {t('nav.settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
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
 * Tutor App layout (§7.3): a left sidebar on desktop, a top bar with the
 * breadcrumb and avatar menu, and a drawer behind a menu button on phones.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations('shell');
  const tc = useTranslations('common');
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {tc('skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-border bg-surface lg:block">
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
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur md:px-8">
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
          <Breadcrumbs className="min-w-0 flex-1" />
          <AccountMenu />
        </header>
        <PendingApprovalBanner />
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
