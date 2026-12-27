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
import { type ReactNode } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { DASHBOARD_CONTENT_CLASS } from '@/components/dashboard/dashboard-page';
import { DashboardNavUser } from '@/components/dashboard/nav-user';
import {
  Sidebar as AppSidebar,
  SidebarContent,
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
        <DashboardNavUser />
      </AppSidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <p className="text-sm font-semibold text-foreground">{pageLabel}</p>
        </header>
        <div className={DASHBOARD_CONTENT_CLASS}>{children}</div>
      </SidebarInset>
    </>
  );
}

export function AssociateSidebar({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider>
        <AssociateShell>{children}</AssociateShell>
      </SidebarProvider>
    </TooltipProvider>
  );
}