'use client';

import { useCallback, useEffect, useState } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { MemberDirectoryClassChart } from '@/components/members/member-directory-class-chart';
import { MemberDirectoryTable } from '@/components/members/member-directory-table';
import { Card, CardContent } from '@/components/ui/card';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getMemberSummary,
  listMembers,
  type MemberDirectoryFilters,
  type MemberDirectoryList,
  type MemberDirectorySortBy,
  type MemberDirectorySortOrder,
  type MemberDirectorySummary,
} from '@/lib/api/members';
import { canViewMemberDirectory } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

const CLASS_ALL = 'all';
const DEFAULT_PAGE_SIZE = 20;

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
  const [studyClassFilter, setStudyClassFilter] = useState<string>(CLASS_ALL);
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
    studyClass: studyClassFilter === CLASS_ALL ? undefined : studyClassFilter,
  };

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, studyClassFilter]);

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
  }, [debouncedQ, studyClassFilter]);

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
  }, [debouncedQ, studyClassFilter, page, pageSize, sortBy, sortOrder]);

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

  const hasActiveFilters =
    searchInput.trim().length > 0 || studyClassFilter !== CLASS_ALL;

  const filteredEmpty =
    debouncedQ.length > 0 || studyClassFilter !== CLASS_ALL;

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedQ('');
    setStudyClassFilter(CLASS_ALL);
    setPage(1);
  }, []);

  if (!isAllowed) return <NoAccess />;
  if (summaryState.status === 'forbidden') {
    return <NoAccess message={summaryState.message} />;
  }

  const summary = summaryState.status === 'ready' ? summaryState.summary : null;
  const list = listState.status === 'ready' ? listState.list : null;
  const listLoading = listState.status === 'loading';

  const showInitialLoading =
    summaryState.status === 'loading' && listState.status === 'loading';

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Members"
        title="Fellowship directory"
        description="Class breakdown, searchable roster, and pagination for top officers."
      />

      {summaryState.status === 'error' ? (
        <ErrorState message={summaryState.message} />
      ) : null}
      {listState.status === 'error' ? <ErrorState message={listState.message} /> : null}

      {showInitialLoading ? (
        <LoadingState label="Loading directory" />
      ) : (
        <>
          <MemberDirectoryClassChart
            summary={summary}
            isLoading={summaryState.status === 'loading'}
          />

          <Card className={cn(dashboardCardClassName, 'overflow-hidden')}>
            <CardContent className="p-4 sm:p-5">
              {listLoading && !list ? (
                <LoadingState label="Loading members" />
              ) : (
                <MemberDirectoryTable
                  rows={list?.members ?? []}
                  total={list?.total ?? summary?.total ?? 0}
                  page={list?.page ?? page}
                  pageSize={list?.pageSize ?? pageSize}
                  totalPages={list?.totalPages ?? 0}
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  isLoading={listLoading}
                  searchInput={searchInput}
                  onSearchInputChange={setSearchInput}
                  studyClassFilter={studyClassFilter}
                  onStudyClassFilterChange={setStudyClassFilter}
                  hasActiveFilters={hasActiveFilters}
                  filteredEmpty={filteredEmpty}
                  onResetFilters={handleResetFilters}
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