'use client';

import { useCallback, useEffect, useState } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { AssociateDirectoryTable } from '@/components/associates/associate-directory-table';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  listAssociateDirectory,
  type AssociateDirectoryList,
  type AssociateDirectorySortBy,
  type AssociateDirectorySortOrder,
} from '@/lib/api/associates';
import { canViewAssociateDirectory } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

const DEFAULT_PAGE_SIZE = 20;

type ListState =
  | { status: 'loading' }
  | { status: 'ready'; list: AssociateDirectoryList }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

export function AssociateDirectoryOverview() {
  const actor = useCurrentActor();
  const isAllowed = canViewAssociateDirectory(actor);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortBy, setSortBy] = useState<AssociateDirectorySortBy>('lastName');
  const [sortOrder, setSortOrder] = useState<AssociateDirectorySortOrder>('asc');
  const [listState, setListState] = useState<ListState>({ status: 'loading' });

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQ(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ]);

  const loadList = useCallback(() => {
    setListState({ status: 'loading' });
    listAssociateDirectory({
      q: debouncedQ || undefined,
      page,
      pageSize,
      sortBy,
      sortOrder,
    })
      .then((list) => setListState({ status: 'ready', list }))
      .catch((error: unknown) => {
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (apiError.kind === 'forbidden') {
          setListState({ status: 'forbidden', message: apiError.message });
          return;
        }
        setListState({
          status: 'error',
          message: getUserFacingMessage(error),
        });
      });
  }, [debouncedQ, page, pageSize, sortBy, sortOrder]);

  useEffect(() => {
    if (!isAllowed) return;
    loadList();
  }, [isAllowed, loadList]);

  const handleSortChange = useCallback(
    (nextSortBy: AssociateDirectorySortBy, nextSortOrder: AssociateDirectorySortOrder) => {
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

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedQ('');
    setPage(1);
  }, []);

  if (!isAllowed) return <NoAccess />;
  if (listState.status === 'forbidden') {
    return <NoAccess message={listState.message} />;
  }

  const list = listState.status === 'ready' ? listState.list : null;
  const listLoading = listState.status === 'loading';
  const hasActiveFilters = searchInput.trim().length > 0;
  const filteredEmpty = debouncedQ.length > 0;

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Associates"
        title="Associate members"
        description="Searchable roster of approved associates for associate officers."
      />

      {listState.status === 'error' ? (
        <ErrorState message={listState.message} onRetry={loadList} />
      ) : null}

      {listLoading && !list ? (
        <LoadingState label="Loading associates" />
      ) : (
        <Card className={cn(dashboardCardClassName, 'overflow-hidden')}>
          <CardContent className="p-4 sm:p-5">
            <AssociateDirectoryTable
              rows={list?.members ?? []}
              total={list?.total ?? 0}
              page={list?.page ?? page}
              pageSize={list?.pageSize ?? pageSize}
              totalPages={list?.totalPages ?? 0}
              sortBy={sortBy}
              sortOrder={sortOrder}
              isLoading={listLoading}
              searchInput={searchInput}
              onSearchInputChange={setSearchInput}
              hasActiveFilters={hasActiveFilters}
              filteredEmpty={filteredEmpty}
              onResetFilters={handleResetFilters}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
              onSortChange={handleSortChange}
            />
          </CardContent>
        </Card>
      )}
    </DashboardPage>
  );
}