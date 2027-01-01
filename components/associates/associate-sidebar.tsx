'use client';

import {
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  House,
  UserRound,
  UserRoundCog,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type CSSProperties, type ReactNode } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { DASHBOARD_CONTENT_CLASS } from '@/components/dashboard/dashboard-page';
import { DashboardNavUser } from '@/components/dashboard/nav-user';
import { StatusBadge } from '@/components/dashboard/status-badge';
import {
  Sidebar as AppSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { ActorProfile } from '@/lib/api/auth';
import {
  canManageOwnProfile,
  canAppointAssociateOfficers,
  canReviewAssociateApplications,
  canViewAssociateDirectory,
  canViewEvents,
} from '@/lib/auth/access';
import { YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  isVisible: (actor: ActorProfile) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/associates/dashboard/home', label: 'Home', icon: House, isVisible: () => true },
  { href: '/associates/dashboard/events', label: 'Events', icon: CalendarDays, isVisible: canViewEvents },
  {
    href: '/associates/dashboard/members',
    label: 'Associates',
    icon: ContactRound,
    isVisible: canViewAssociateDirectory,
  },
  {
    href: '/associates/dashboard/officers',
    label: 'Leadership',
    icon: UserRoundCog,
    isVisible: canAppointAssociateOfficers,
  },
  {
    href: '/associates/dashboard/applications',
    label: 'Applications',
    icon: ClipboardCheck,
    isVisible: canReviewAssociateApplications,
  },
  {
    href: '/associates/dashboard/profile',
    label: 'My profile',
    icon: UserRound,
    isVisible: canManageOwnProfile,
  },
];

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AssociateBrand() {
  return (
    <Link
      href="/associates/dashboard/home"
      aria-label="DITSCF associates"
      className="flex items-center gap-3 px-2 py-1"
    >
      <Image
        src="/brand/ditscf-logo-white.svg"
        alt=""
        width={150}
        height={60}
        className="h-9 w-auto object-contain"
        priority
      />
    </Link>
  );
}

function AssociateNavMenu({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {items.map(({ href, label, icon: Icon }) => {
        const isActive = isActivePath(pathname, href);
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
              <Link href={href} onClick={() => setOpenMobile(false)} aria-current={isActive ? 'page' : undefined}>
                <Icon />
                <span>{label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function AssociateShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const actor = useCurrentActor();
  const visibleItems = NAV_ITEMS.filter((item) => item.isVisible(actor));
  const pageLabel =
    NAV_ITEMS.find((item) => isActivePath(pathname, item.href))?.label ?? 'Associates';
  const operativeYear = actor.operativeYear;

  return (
    <>
      <AppSidebar collapsible="offcanvas">
        <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
          <AssociateBrand />
        </SidebarHeader>
        <SidebarContent className="px-2 pt-2">
          <SidebarGroup>
            <SidebarGroupLabel>Associates</SidebarGroupLabel>
            <SidebarGroupContent>
              <AssociateNavMenu items={visibleItems} />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <DashboardNavUser />
        </SidebarFooter>
      </AppSidebar>
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:h-20 sm:px-6">
          <SidebarTrigger className="-ml-1" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{pageLabel}</p>
            {operativeYear ? (
              <p className="truncate text-xs text-muted-foreground">
                Fellowship year {operativeYear.label}
              </p>
            ) : (
              <p className="truncate text-xs text-muted-foreground">Associates area</p>
            )}
          </div>
          {operativeYear ? (
            <StatusBadge
              className="hidden sm:inline-flex"
              tone={operativeYear.status === 'OPEN' ? 'success' : 'warning'}
            >
              {YEAR_STATUS_LABELS[operativeYear.status]}
            </StatusBadge>
          ) : null}
        </header>
        <div className="flex flex-1 flex-col py-6 lg:py-8">
          <div className={`${DASHBOARD_CONTENT_CLASS} px-4 sm:px-6 xl:px-10`}>{children}</div>
        </div>
      </SidebarInset>
    </>
  );
}

export function AssociateSidebar({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider
        className="dashboard-shell member-dashboard"
        style={{ '--sidebar-width': 'clamp(13.5rem, 18.6vw, 16.75rem)' } as CSSProperties}
      >
        <AssociateShell>{children}</AssociateShell>
      </SidebarProvider>
    </TooltipProvider>
  );
}