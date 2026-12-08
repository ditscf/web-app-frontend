'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { EmptyState, ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { MemberDirectoryTable } from '@/components/members/member-directory-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getMemberSummary,
  listMembers,
  type MemberDirectoryFilters,
  type MemberDirectoryList,
  type MemberDirectoryOnboarded,
  type MemberDirectorySortBy,
  type MemberDirectorySortOrder,
  type MemberDirectoryStatus,
  type MemberDirectorySummary,
} from '@/lib/api/members';
import { canViewMemberDirectory } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

const STATUS_ALL = 'all';
const ONBOARDED_ALL = 'all';
const DEFAULT_PAGE_SIZE = 20;

const countChartConfig = {
  count: {
    label: 'Members',
    color: 'var(--accent)',
  },
} satisfies ChartConfig;

type SummaryState =
  | { status: 'loading' }
  | { status: 'ready'; summary: MemberDirectorySummary }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

type ListState =
  | { status: 'loading' }
  | { status: 'ready'; list: MemberDirectoryList }
  | { status: 'error'; message: string };

export function MemberDirectory() {
  const actor = useCurrentActor();
  const isAllowed = canViewMemberDirectory(actor);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(STATUS_ALL);
  const [onboardedFilter, setOnboardedFilter] = useState<string>(ONBOARDED_ALL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortBy, setSortBy] = useState<MemberDirectorySortBy>('lastName');
  const [sortOrder, setSortOrder] = useState<MemberDirectorySortOrder>('asc');
  const [summaryState, setSummaryState] = useState<SummaryState>({ status: 'loading' });
  const [listState, setListState] = useState<ListState>({ status: 'loading' });

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQ(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const filters: MemberDirectoryFilters = {
    q: debouncedQ || undefined,
    status:
      statusFilter === STATUS_ALL
        ? undefined
        : (statusFilter as MemberDirectoryStatus),
    onboarded:
      onboardedFilter === ONBOARDED_ALL
        ? undefined
        : (onboardedFilter as MemberDirectoryOnboarded),
  };

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, statusFilter, onboardedFilter]);

  const loadSummary = useCallback(() => {
    setSummaryState({ status: 'loading' });
    getMemberSummary(filters)
      .then((summary) => setSummaryState({ status: 'ready', summary }))
      .catch((error: unknown) => {
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (apiError.kind === 'forbidden') {
          setSummaryState({ status: 'forbidden', message: apiError.message });
          return;
        }
        setSummaryState({
          status: 'error',
          message: getUserFacingMessage(error),
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filter fields
  }, [debouncedQ, statusFilter, onboardedFilter]);

  const loadList = useCallback(() => {
    setListState({ status: 'loading' });
    listMembers({
      ...filters,
      page,
      pageSize,
      sortBy,
      sortOrder,
    })
      .then((list) => setListState({ status: 'ready', list }))
      .catch((error: unknown) => {
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        setListState({
          status: 'error',
          message: getUserFacingMessage(error),
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filter fields
  }, [debouncedQ, statusFilter, onboardedFilter, page, pageSize, sortBy, sortOrder]);

  useEffect(() => {
    if (!isAllowed) return;
    loadSummary();
  }, [isAllowed, loadSummary]);

  useEffect(() => {
    if (!isAllowed) return;
    loadList();
  }, [isAllowed, loadList]);

  const handleSortChange = useCallback(
    (nextSortBy: MemberDirectorySortBy, nextSortOrder: MemberDirectorySortOrder) => {
      setSortBy(nextSortBy);
      setSortOrder(nextSortOrder);
      setPage(1);
    },
    [],
  );

  const handlePageSizeChange = useCallback((nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(1);
  }, []);

  if (!isAllowed) return <NoAccess />;
  if (summaryState.status === 'forbidden') {
    return <NoAccess message={summaryState.message} />;
  }

  const summary = summaryState.status === 'ready' ? summaryState.summary : null;
  const list = listState.status === 'ready' ? listState.list : null;
  const listLoading = listState.status === 'loading';

  const statusChartData =
    summary?.byStatus.map((row) => ({
      label: row.status === 'ACTIVE' ? 'Active' : 'Associate',
      count: row.count,
    })) ?? [];
  const onboardedChartData =
    summary?.byOnboarded.map((row) => ({
      label: row.onboarded ? 'Onboarded' : 'Not onboarded',
      count: row.count,
    })) ?? [];
  const yearChartData =
    summary?.byYearOfStudy.map((row) => ({
      label: row.yearOfStudy,
      count: row.count,
    })) ?? [];

  const showInitialLoading =
    summaryState.status === 'loading' && listState.status === 'loading';

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Members"
        title="Fellowship directory"
        description="Names and Fellowship IDs for Active Members and Associates. Search, filter, sort, and browse with pagination for top officers."
      />

      <Card className={cn(dashboardCardClassName)}>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold tracking-normal normal-case">
            Search and filters
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2 sm:col-span-1">
            <Label htmlFor="member-search">Search</Label>
            <Input
              id="member-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Name or Fellowship ID"
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="member-status">Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger id="member-status" className="w-full">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={STATUS_ALL}>All statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="ASSOCIATE">Associate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="member-onboarded">Onboarding</Label>
            <Select value={onboardedFilter} onValueChange={setOnboardedFilter}>
              <SelectTrigger id="member-onboarded" className="w-full">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ONBOARDED_ALL}>All</SelectItem>
                <SelectItem value="true">Onboarded</SelectItem>
                <SelectItem value="false">Not onboarded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {summaryState.status === 'error' ? (
        <ErrorState message={summaryState.message} />
      ) : null}
      {listState.status === 'error' ? <ErrorState message={listState.message} /> : null}

      {showInitialLoading ? (
        <LoadingState label="Loading directory" />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <CompositionChart
              title="By status"
              data={statusChartData}
              isLoading={summaryState.status === 'loading'}
            />
            <CompositionChart
              title="By onboarding"
              data={onboardedChartData}
              isLoading={summaryState.status === 'loading'}
            />
            <CompositionChart
              title="By year of study"
              data={yearChartData}
              isLoading={summaryState.status === 'loading'}
            />
          </div>

          <Card className={cn(dashboardCardClassName)}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
              <CardTitle className="text-base font-semibold tracking-normal normal-case">
                Directory
              </CardTitle>
              {summary ? (
                <p className="text-sm text-muted-foreground">
                  {summary.total} {summary.total === 1 ? 'member' : 'members'}
                </p>
              ) : null}
            </CardHeader>
            <CardContent>
              {listLoading && !list ? (
                <LoadingState label="Loading members" />
              ) : list && list.total === 0 && !listLoading ? (
                <EmptyState
                  title="No members match"
                  description="Try a different name, Fellowship ID, or filter."
                />
              ) : (
                <MemberDirectoryTable
                  rows={list?.members ?? []}
                  total={list?.total ?? 0}
                  page={list?.page ?? page}
                  pageSize={list?.pageSize ?? pageSize}
                  totalPages={list?.totalPages ?? 0}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  isLoading={listLoading}
                  onPageChange={setPage}
                  onPageSizeChange={handlePageSizeChange}
                  onSortChange={handleSortChange}
                />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </DashboardPage>
  );
}

function CompositionChart({
  title,
  data,
  isLoading,
}: {
  title: string;
  data: { label: string; count: number }[];
  isLoading: boolean;
}) {
  return (
    <Card className={cn(dashboardCardClassName)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data for this filter.</p>
        ) : (
          <ChartContainer config={countChartConfig} className="aspect-4/3 w-full">
            <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                interval={0}
                angle={data.length > 4 ? -25 : 0}
                textAnchor={data.length > 4 ? 'end' : 'middle'}
                height={data.length > 4 ? 60 : 30}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={0} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}