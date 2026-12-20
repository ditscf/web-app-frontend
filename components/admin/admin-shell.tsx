'use client';

import {
  CalendarRange,
  ContactRound,
  HandCoins,
  House,
  Library,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type CSSProperties, type ReactNode } from 'react';
import { useAdminSession } from '@/components/admin/admin-session';
import { DASHBOARD_CONTENT_CLASS } from '@/components/dashboard/dashboard-page';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { FELLOWSHIP_YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: House },
  { href: '/admin/members', label: 'Member directory', icon: ContactRound },
  { href: '/admin/offerings', label: 'Offerings', icon: HandCoins },
  { href: '/admin/catalog', label: 'Catalog', icon: Library },
  { href: '/admin/open-year', label: 'Open year', icon: CalendarRange },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function currentPageLabel(pathname: string): string {
  const match = [...NAV_ITEMS]
    .sort((left, right) => right.href.length - left.href.length)
    .find((item) => isActivePath(pathname, item.href));
  return match?.label ?? 'Admin';
}

function AdminNavMenu() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = isActivePath(pathname, href);
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
              <Link
                href={href}
                onClick={() => setOpenMobile(false)}
                aria-current={isActive ? 'page' : undefined}
              >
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

function yearTone(status: OperatorYearStatusTone): 'success' | 'warning' | 'neutral' {
  if (status === 'OPEN') return 'success';
  if (status === 'CLOSED') return 'warning';
  return 'neutral';
}

type OperatorYearStatusTone = 'OPEN' | 'CLOSED' | 'ARCHIVED';

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { operator, years, selectedYear, setSelectedYearId, signOut } =
    useAdminSession();

  return (
    <TooltipProvider>
      <SidebarProvider
        className="dashboard-shell admin-dashboard"
        style={{ '--sidebar-width': 'clamp(13.5rem, 18.6vw, 16.75rem)' } as CSSProperties}
      >
        <AppSidebar collapsible="offcanvas">
          <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
            <Link href="/admin" aria-label="DITSCF admin" className="flex items-center gap-3 px-2 py-1">
              <Image
                src="/brand/ditscf-logo-white.svg"
                alt=""
                width={150}
                height={60}
                className="h-9 w-auto object-contain"
                priority
              />
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-2 pt-2">
            <SidebarGroup>
              <SidebarGroupLabel>Super admin</SidebarGroupLabel>
              <SidebarGroupContent>
                <AdminNavMenu />
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </AppSidebar>
        <SidebarInset className="bg-background">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:h-20 sm:px-6">
            <SidebarTrigger className="-ml-1" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {currentPageLabel(pathname)}
              </p>
              <p className="truncate text-xs text-muted-foreground">{operator.email}</p>
            </div>
            {years.length > 0 ? (
              <Select
                value={selectedYear?.id}
                onValueChange={setSelectedYearId}
              >
                <SelectTrigger className="h-9 w-[11.5rem]" aria-label="Fellowship year">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {selectedYear ? (
              <StatusBadge
                className="hidden sm:inline-flex"
                tone={yearTone(selectedYear.status)}
              >
                {FELLOWSHIP_YEAR_STATUS_LABELS[selectedYear.status]}
              </StatusBadge>
            ) : null}
            <Button type="button" variant="outline" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          </header>
          <div className="flex flex-1 flex-col py-6 lg:py-8">
            <div className={`${DASHBOARD_CONTENT_CLASS} px-4 sm:px-6 xl:px-10`}>{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
