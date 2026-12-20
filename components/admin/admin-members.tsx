'use client';

import { useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { PageHeader } from '@/components/dashboard/page-header';
import { MemberDirectoryClassChart } from '@/components/members/member-directory-class-chart';
import { MemberDirectoryTable } from '@/components/members/member-directory-table';
import { Card, CardContent } from '@/components/ui/card';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  type MemberDirectoryFilters,
  type MemberDirectoryList,
  type MemberDirectorySortBy,
  type MemberDirectorySortOrder,
  type MemberDirectorySummary,
} from '@/lib/api/members';
import {
  getOperatorMemberSummary,
  listOperatorMembers,
} from '@/lib/api/operator';
import { cn } from '@/lib/utils';

const CLASS_ALL = 'all';
const DEFAULT_PAGE_SIZE = 20;

export function AdminMembers() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [studyClassFilter, setStudyClassFilter] = useState(CLASS_ALL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortBy, setSortBy] = useState<MemberDirectorySortBy>('lastName');
  const [sortOrder, setSortOrder] = useState<MemberDirectorySortOrder>('asc');
  const [summary, setSummary] = useState<MemberDirectorySummary | null>(null);
  const [list, setList] = useState<MemberDirectoryList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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

  const load = useCallback(() => {
    setIsLoading(true);
    setError(null);
    void Promise.all([
      getOperatorMemberSummary(filters),
      listOperatorMembers({
        ...filters,
        page,
        pageSize,
        sortBy,
        sortOrder,
      }),
    ])
      .then(([nextSummary, nextList]) => {
        setSummary(nextSummary);
        setList(nextList);
      })
      .catch((caught: unknown) => {
        if (toApiError(caught).kind === 'unauthenticated') return;
        setError(getUserFacingMessage(caught));
      })
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filter fields
  }, [debouncedQ, studyClassFilter, page, pageSize, sortBy, sortOrder]);

  useEffect(() => {
    load();
  }, [load]);

  const hasActiveFilters =
    searchInput.trim().length > 0 || studyClassFilter !== CLASS_ALL;

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Members"
        title="Fellowship directory"
        description="Read-only roster of Active Members and Associates. Email, phone, and date of birth stay hidden."
      />
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {isLoading && !list ? (
        <LoadingState label="Loading members" />
      ) : (
        <>
          <MemberDirectoryClassChart summary={summary} isLoading={isLoading && !summary} />
          <Card className={cn(dashboardCardClassName, 'overflow-hidden')}>
            <CardContent className="p-4 sm:p-5">
              <MemberDirectoryTable
                rows={list?.members ?? []}
                total={list?.total ?? summary?.total ?? 0}
                page={list?.page ?? page}
                pageSize={list?.pageSize ?? pageSize}
                totalPages={list?.totalPages ?? 0}
                sortBy={sortBy}
                sortOrder={sortOrder}
                isLoading={isLoading}
                searchInput={searchInput}
                onSearchInputChange={setSearchInput}
                studyClassFilter={studyClassFilter}
                onStudyClassFilterChange={setStudyClassFilter}
                hasActiveFilters={hasActiveFilters}
                filteredEmpty={debouncedQ.length > 0 || studyClassFilter !== CLASS_ALL}
                onResetFilters={() => {
                  setSearchInput('');
                  setDebouncedQ('');
                  setStudyClassFilter(CLASS_ALL);
                  setPage(1);
                }}
                onPageChange={setPage}
                onPageSizeChange={(next) => {
                  setPageSize(next);
                  setPage(1);
                }}
                onSortChange={(nextSortBy, nextSortOrder) => {
                  setSortBy(nextSortBy);
                  setSortOrder(nextSortOrder);
                  setPage(1);
                }}
              />
            </CardContent>
          </Card>
        </>
      )}
    </DashboardPage>
  );
}
