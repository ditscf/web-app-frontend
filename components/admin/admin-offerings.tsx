'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAdminSession } from '@/components/admin/admin-session';
import { EmptyState, ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { PageHeader } from '@/components/dashboard/page-header';
import { OfferingsDailyChart } from '@/components/offerings/offerings-daily-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getOperatorOfferingsSeries,
  listOperatorOfferings,
  type OperatorOfferingsList,
} from '@/lib/api/operator';
import { offeringDayTotal, type OfferingSeriesPoint } from '@/lib/api/offerings';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

function formatTzs(amount: number): string {
  return `${amount.toLocaleString('en-TZ')} TZS`;
}

function formatOfferedOn(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export function AdminOfferings() {
  const { selectedYear } = useAdminSession();
  const [list, setList] = useState<OperatorOfferingsList | null>(null);
  const [points, setPoints] = useState<OfferingSeriesPoint[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(() => {
    if (!selectedYear) {
      setList(null);
      setPoints([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    void Promise.all([
      listOperatorOfferings(selectedYear.id, { page, pageSize }),
      getOperatorOfferingsSeries(selectedYear.id),
    ])
      .then(([nextList, series]) => {
        setList(nextList);
        setPoints(series.points);
      })
      .catch((caught: unknown) => {
        if (toApiError(caught).kind === 'unauthenticated') return;
        setError(getUserFacingMessage(caught));
      })
      .finally(() => setIsLoading(false));
  }, [page, pageSize, selectedYear]);

  useEffect(() => {
    setPage(1);
  }, [selectedYear?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const total = list?.total ?? 0;
  const totalPages = list?.totalPages ?? 0;
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(page * pageSize, total);

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Offerings"
        title="Daily totals"
        description={
          selectedYear
            ? `Read-only offerings for ${selectedYear.label}.`
            : 'Select a fellowship year to view offerings.'
        }
      />
      {!selectedYear ? (
        <EmptyState
          title="No year selected"
          description="Open a fellowship year first, then choose it from the year menu."
        />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : isLoading && !list ? (
        <LoadingState label="Loading offerings" />
      ) : (
        <>
          <OfferingsDailyChart
            points={points}
            isLoading={isLoading && points.length === 0}
            emptyLabel="No offerings recorded for this year."
          />
          <Card className={dashboardCardClassName}>
            <CardHeader>
              <CardTitle>Daily totals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Total recorded: {formatTzs(list?.totalTzs ?? 0)}
              </p>
              {(list?.offerings.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">No offerings recorded for this year.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {list?.offerings.map((row) => (
                    <li key={row.id} className="py-3">
                      <p className="font-medium">{formatOfferedOn(row.offeredOn)}</p>
                      <p className="text-sm text-muted-foreground">
                        General {formatTzs(row.amountTzs)} · Secret{' '}
                        {formatTzs(row.secretAmountTzs)}
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        Day total {formatTzs(offeringDayTotal(row))}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {total > 0 ? (
                <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Showing {rangeStart}–{rangeEnd} of {total}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Select
                      value={String(pageSize)}
                      onValueChange={(value) => {
                        setPageSize(Number(value));
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="h-9 w-18" aria-label="Rows per page">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAGE_SIZE_OPTIONS.map((size) => (
                          <SelectItem key={size} value={String(size)}>
                            {size}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Pagination className="mx-0 w-auto justify-end">
                      <PaginationContent>
                        <PaginationItem>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => setPage((current) => current - 1)}
                          >
                            Previous
                          </Button>
                        </PaginationItem>
                        <PaginationItem>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={totalPages === 0 || page >= totalPages}
                            onClick={() => setPage((current) => current + 1)}
                          >
                            Next
                          </Button>
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </>
      )}
    </DashboardPage>
  );
}
