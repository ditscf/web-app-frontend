'use client';

import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { OfferingsDailyChart } from '@/components/offerings/offerings-daily-chart';
import {
  OfferingUpsertDialog,
  type OfferingUpsertInitialValues,
} from '@/components/offerings/offering-upsert-dialog';
import { Button } from '@/components/ui/button';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getOfferingsSeries,
  listOfferings,
  offeringDayTotal,
  removeOffering,
  type OfferingSeriesPoint,
  type OfferingView,
} from '@/lib/api/offerings';
import {
  canCorrectClosedYearOfferings,
  canManageOfferings,
  canViewOfferings,
} from '@/lib/auth/access';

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

export function OfferingsPage() {
  const actor = useCurrentActor();
  const canView = canViewOfferings(actor);
  const canMutate = useMemo(
    () => canManageOfferings(actor) || canCorrectClosedYearOfferings(actor),
    [actor],
  );

  const [offerings, setOfferings] = useState<OfferingView[]>([]);
  const [totalTzs, setTotalTzs] = useState(0);
  const [yearLabel, setYearLabel] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [seriesPoints, setSeriesPoints] = useState<OfferingSeriesPoint[]>([]);
  const [isSeriesLoading, setIsSeriesLoading] = useState(true);
  const [removeTarget, setRemoveTarget] = useState<OfferingView | null>(null);
  const [upsertOpen, setUpsertOpen] = useState(false);
  const [upsertMode, setUpsertMode] = useState<'add' | 'edit'>('add');
  const [upsertInitial, setUpsertInitial] = useState<
    OfferingUpsertInitialValues | undefined
  >(undefined);

  const reloadList = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await listOfferings({ page, pageSize });
      setOfferings(data.offerings);
      setTotalTzs(data.totalTzs);
      setYearLabel(data.operativeYear.label);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      if (data.totalPages > 0 && page > data.totalPages) {
        setPage(data.totalPages);
      }
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (apiError.kind === 'forbidden') {
        setIsForbidden(true);
        return;
      }
      setLoadError(getUserFacingMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize]);

  const reloadSeries = useCallback(async () => {
    setIsSeriesLoading(true);
    try {
      const data = await getOfferingsSeries();
      setSeriesPoints(data.points);
      setYearLabel((current) => current ?? data.operativeYear.label);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (apiError.kind === 'forbidden') {
        setIsForbidden(true);
        return;
      }
      toast.error("We couldn't load the chart", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsSeriesLoading(false);
    }
  }, []);

  const refreshOfferings = useCallback(async () => {
    await Promise.all([reloadList(), reloadSeries()]);
  }, [reloadList, reloadSeries]);

  useEffect(() => {
    if (!canView) return;
    void reloadList();
  }, [canView, reloadList]);

  useEffect(() => {
    if (!canView) return;
    void reloadSeries();
  }, [canView, reloadSeries]);

  if (!canView) {
    return <NoAccess />;
  }

  if (isForbidden) {
    return <NoAccess />;
  }

  async function handleRemoveConfirm() {
    if (!removeTarget) return;
    try {
      await removeOffering(removeTarget.id);
      toast.success(`Removed offering for ${removeTarget.offeredOn}`);
      setRemoveTarget(null);
      await refreshOfferings();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't remove that offering", {
        description: getUserFacingMessage(error),
      });
    }
  }

  function handleAddOffering() {
    setUpsertMode('add');
    setUpsertInitial(undefined);
    setUpsertOpen(true);
  }

  function handleEditRow(row: OfferingView) {
    setUpsertMode('edit');
    setUpsertInitial({
      offeredOn: row.offeredOn,
      amountTzs: row.amountTzs,
      secretAmountTzs: row.secretAmountTzs,
    });
    setUpsertOpen(true);
  }

  function handlePageSizeChange(nextPageSize: number) {
    setPageSize(nextPageSize);
    setPage(1);
  }

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(page * pageSize, total);
  const canPrevious = page > 1;
  const canNext = totalPages > 0 && page < totalPages;

  return (
    <DashboardPage>
      <PageHeader
        title="Offerings"
        description={
          yearLabel
            ? `General and secret offering totals for ${yearLabel}.`
            : 'Daily fellowship general and secret offering totals.'
        }
        actions={
          canMutate ? (
            <Button type="button" size="sm" onClick={handleAddOffering}>
              <Plus size={16} aria-hidden />
              Add offering
            </Button>
          ) : null
        }
      />

      {isLoading && offerings.length === 0 && !loadError ? (
        <LoadingState label="Loading offerings…" />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void refreshOfferings()} />
      ) : (
        <>
          <OfferingsDailyChart
            points={seriesPoints}
            isLoading={isSeriesLoading && seriesPoints.length === 0}
          />

          <Card className={dashboardCardClassName}>
          <CardHeader>
            <CardTitle className="font-semibold tracking-normal normal-case">
              Daily totals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Total recorded: {formatTzs(totalTzs)}
            </p>
            {offerings.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No offerings recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {offerings.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-medium">{formatOfferedOn(row.offeredOn)}</p>
                      <p className="text-sm text-muted-foreground">
                        General {formatTzs(row.amountTzs)} · Secret{' '}
                        {formatTzs(row.secretAmountTzs)}
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        Day total {formatTzs(offeringDayTotal(row))}
                      </p>
                    </div>
                    {canMutate ? (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditRow(row)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setRemoveTarget(row)}
                        >
                          Remove
                        </Button>
                      </div>
                    ) : null}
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
                  <div className="flex items-center gap-2">
                    <span className="text-sm whitespace-nowrap text-muted-foreground">
                      Rows per page
                    </span>
                    <Select
                      value={String(pageSize)}
                      onValueChange={(value) =>
                        handlePageSizeChange(Number(value))
                      }
                    >
                      <SelectTrigger
                        className="h-9 w-18"
                        aria-label="Rows per page"
                      >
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
                  </div>
                  <Pagination className="mx-0 w-auto justify-end">
                    <PaginationContent>
                      <PaginationItem>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canPrevious || isLoading}
                          onClick={() => setPage(page - 1)}
                        >
                          Previous
                        </Button>
                      </PaginationItem>
                      <PaginationItem>
                        <span className="px-2 text-sm text-muted-foreground">
                          Page {totalPages === 0 ? 0 : page} of {totalPages}
                        </span>
                      </PaginationItem>
                      <PaginationItem>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canNext || isLoading}
                          onClick={() => setPage(page + 1)}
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

      <OfferingUpsertDialog
        open={upsertOpen}
        onOpenChange={setUpsertOpen}
        mode={upsertMode}
        initialValues={upsertInitial}
        onSaved={refreshOfferings}
      />

      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Remove offering?</AlertDialogTitle>
          <AlertDialogDescription>
            {removeTarget
              ? `Remove ${formatTzs(offeringDayTotal(removeTarget))} (general + secret) recorded on ${formatOfferedOn(removeTarget.offeredOn)}?`
              : null}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleRemoveConfirm()}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardPage>
  );
}