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
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  listOperatorPendingApplications,
  type PendingApplication,
} from '@/lib/api/operator';
import { yearOfStudyJoinedLabel } from '@/lib/onboarding-options';
import { cn } from '@/lib/utils';

const CLASS_ALL = 'all';
const DEFAULT_PAGE_SIZE = 20;

type MembersView = 'roster' | 'pending';

const submittedFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function AdminMembers() {
  const [view, setView] = useState<MembersView>('roster');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [studyClassFilter, setStudyClassFilter] = useState(CLASS_ALL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortBy, setSortBy] = useState<MemberDirectorySortBy>('lastName');
  const [sortOrder, setSortOrder] = useState<MemberDirectorySortOrder>('asc');
  const [summary, setSummary] = useState<MemberDirectorySummary | null>(null);
  const [list, setList] = useState<MemberDirectoryList | null>(null);
  const [pending, setPending] = useState<PendingApplication[] | null>(null);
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
    if (view === 'pending') {
      void listOperatorPendingApplications()
        .then((applications) => setPending(applications))
        .catch((caught: unknown) => {
          if (toApiError(caught).kind === 'unauthenticated') return;
          setError(getUserFacingMessage(caught));
        })
        .finally(() => setIsLoading(false));
      return;
    }
    void listOperatorPendingApplications()
      .then((applications) => setPending(applications))
      .catch(() => {
        /* badge only */
      });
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
  }, [view, debouncedQ, studyClassFilter, page, pageSize, sortBy, sortOrder]);

  useEffect(() => {
    load();
  }, [load]);

  const hasActiveFilters =
    searchInput.trim().length > 0 || studyClassFilter !== CLASS_ALL;

  return (
    <DashboardPage className="admin-dashboard">
      <PageHeader
        eyebrow="Members"
        title="Fellowship directory"
        description="Same roster officers see for Active Members and Associates, plus self-service registrations still awaiting secretary approval. Contact details appear only on the pending queue."
      />

      <MembersViewBar view={view} setView={setView} pendingCount={pending?.length} />

      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {view === 'roster' ? (
        isLoading && !list ? (
          <LoadingState label="Loading directory" />
        ) : (
          <>
            <MemberDirectoryClassChart
              summary={summary}
              isLoading={isLoading && !summary}
            />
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
                  filteredEmpty={
                    debouncedQ.length > 0 || studyClassFilter !== CLASS_ALL
                  }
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
        )
      ) : isLoading && !pending ? (
        <LoadingState label="Loading pending registrations" />
      ) : (
        <Card className={cn(dashboardCardClassName, 'overflow-hidden')}>
          <CardContent className="p-0">
            <PendingRegistrationsTable rows={pending ?? []} />
          </CardContent>
        </Card>
      )}
    </DashboardPage>
  );
}

function MembersViewBar({
  view,
  setView,
  pendingCount,
}: {
  view: MembersView;
  setView: (value: MembersView) => void;
  pendingCount?: number;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        variant={view === 'roster' ? 'default' : 'outline'}
        className="rounded-full"
        onClick={() => setView('roster')}
      >
        Approved roster
      </Button>
      <Button
        type="button"
        size="sm"
        variant={view === 'pending' ? 'default' : 'outline'}
        className="rounded-full"
        onClick={() => setView('pending')}
      >
        Awaiting approval
        {pendingCount != null && pendingCount > 0 ? ` (${pendingCount})` : ''}
      </Button>
    </div>
  );
}

function PendingRegistrationsTable({ rows }: { rows: PendingApplication[] }) {
  if (rows.length === 0) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        No self-service registrations are waiting for the General Secretary or
        Vice General Secretary.
      </p>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Class</TableHead>
          <TableHead>Course</TableHead>
          <TableHead>Intake year</TableHead>
          <TableHead>Submitted</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.applicationId}>
            <TableCell className="font-medium">
              {row.applicant.firstName} {row.applicant.lastName}
            </TableCell>
            <TableCell className="text-sm">{row.applicant.email}</TableCell>
            <TableCell className="text-sm tabular-nums">{row.applicant.phone}</TableCell>
            <TableCell className="text-sm">{row.applicant.class}</TableCell>
            <TableCell className="text-sm">{row.applicant.course}</TableCell>
            <TableCell className="text-sm">
              {yearOfStudyJoinedLabel(row.applicant.yearOfStudy)}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {submittedFormat.format(new Date(row.submittedAt))}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}