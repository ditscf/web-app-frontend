'use client';

import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import {
  CashbookEntryDialog,
  toCashbookEntryInitial,
} from '@/components/fellowship-cashbook/cashbook-entry-dialog';
import { CashbookOpeningBalanceDialog } from '@/components/fellowship-cashbook/cashbook-opening-balance-dialog';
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
  downloadCashbookFinancialExport,
  entryCategoryCode,
  getCashbookSummary,
  listCashbookEntries,
  removeCashbookEntry,
  type CashbookEntry,
  type CashbookEntryType,
  type CashbookSummary,
} from '@/lib/api/fellowship-cashbook';
import {
  canCorrectClosedYearCashbook,
  canManageFellowshipCashbook,
  canViewFellowshipCashbook,
} from '@/lib/auth/access';
import { categoryLabelForCode } from '@/lib/fellowship-cashbook-categories';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

function formatTzs(amount: number): string {
  return `${amount.toLocaleString('en-TZ')} TZS`;
}

function formatOccurredOn(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export function CashbookPage() {
  const actor = useCurrentActor();
  const canView = canViewFellowshipCashbook(actor);
  const canMutate = useMemo(
    () =>
      canManageFellowshipCashbook(actor) || canCorrectClosedYearCashbook(actor),
    [actor],
  );

  const [summary, setSummary] = useState<CashbookSummary | null>(null);
  const [entries, setEntries] = useState<CashbookEntry[]>([]);
  const [filterType, setFilterType] = useState<'all' | CashbookEntryType>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [removeTarget, setRemoveTarget] = useState<CashbookEntry | null>(null);
  const [entryDialogOpen, setEntryDialogOpen] = useState(false);
  const [entryMode, setEntryMode] = useState<'add' | 'edit'>('add');
  const [editEntry, setEditEntry] = useState<CashbookEntry | null>(null);
  const [openingDialogOpen, setOpeningDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const reloadAll = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [summaryData, listData] = await Promise.all([
        getCashbookSummary(),
        listCashbookEntries({
          page,
          pageSize,
          entryType: filterType === 'all' ? undefined : filterType,
        }),
      ]);
      setSummary(summaryData);
      setEntries(listData.entries);
      setTotal(listData.total);
      setTotalPages(listData.totalPages);
      if (listData.totalPages > 0 && page > listData.totalPages) {
        setPage(listData.totalPages);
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
  }, [page, pageSize, filterType]);

  useEffect(() => {
    if (!canView) return;
    void reloadAll();
  }, [canView, reloadAll]);

  useEffect(() => {
    setPage(1);
  }, [filterType, pageSize]);

  if (!canView) {
    return <NoAccess />;
  }

  if (isForbidden) {
    return <NoAccess />;
  }

  async function handleExportExcel() {
    setIsExporting(true);
    try {
      const { blob, filename } = await downloadCashbookFinancialExport();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success('Financial report downloaded.');
    } catch (error) {
      toast.error(getUserFacingMessage(error));
    } finally {
      setIsExporting(false);
    }
  }

  async function handleRemove() {
    if (!removeTarget) return;
    try {
      const nextSummary = await removeCashbookEntry(removeTarget.id);
      setSummary(nextSummary);
      toast.success('Entry removed.');
      setRemoveTarget(null);
      await reloadAll();
    } catch (error) {
      toast.error(getUserFacingMessage(error));
    }
  }

  return (
    <DashboardPage>
      <PageHeader
        title="Fellowship cashbook"
        description="Ledger income and expenses for the operative year. Daily offerings are counted automatically."
        actions={
          <Button
            type="button"
            variant="outline"
            disabled={isExporting || isLoading}
            onClick={() => void handleExportExcel()}
          >
            <Download className="mr-2 size-4" />
            {isExporting ? 'Preparing…' : 'Export Excel'}
          </Button>
        }
      />

      {isLoading && !summary ? (
        <LoadingState label="Loading cashbook…" />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void reloadAll()} />
      ) : summary ? (
        <>
          <Card className={dashboardCardClassName}>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>{summary.operativeYear.label} — balance</CardTitle>
              {canMutate ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpeningDialogOpen(true)}
                >
                  Set opening balance
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <SummaryRow label="Opening balance" value={formatTzs(summary.openingBalanceTzs)} />
              <SummaryRow
                label="Offerings (from ledger)"
                value={formatTzs(summary.offeringsTotalTzs)}
                hint={
                  <Link
                    href="/dashboard/offerings"
                    className="text-sm text-primary underline-offset-4 hover:underline"
                  >
                    View & record offerings
                  </Link>
                }
              />
              <SummaryRow label="Other income" value={formatTzs(summary.ledgerIncomeTzs)} />
              <SummaryRow label="Expenses" value={formatTzs(summary.ledgerExpenseTzs)} />
              <SummaryRow
                label="Combined balance"
                value={formatTzs(summary.combinedBalanceTzs)}
                emphasis
              />
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Select
              value={filterType}
              onValueChange={(v) => setFilterType(v as typeof filterType)}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All entries</SelectItem>
                <SelectItem value="INCOME">Income only</SelectItem>
                <SelectItem value="EXPENSE">Expenses only</SelectItem>
              </SelectContent>
            </Select>
            {canMutate ? (
              <Button
                type="button"
                onClick={() => {
                  setEntryMode('add');
                  setEditEntry(null);
                  setEntryDialogOpen(true);
                }}
              >
                <Plus className="mr-2 size-4" />
                Add entry
              </Button>
            ) : null}
          </div>

          <Card className={dashboardCardClassName}>
            <CardHeader>
              <CardTitle>Ledger entries</CardTitle>
            </CardHeader>
            <CardContent>
              {entries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No entries yet.</p>
              ) : (
                <ul className="divide-y">
                  {entries.map((entry) => {
                    const code = entryCategoryCode(entry);
                    const typeLabel =
                      entry.entryType === 'INCOME' ? 'Income' : 'Expense';
                    return (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-start justify-between gap-3 py-3"
                      >
                        <div className="space-y-1">
                          <p className="font-medium">
                            {formatOccurredOn(entry.occurredOn)} · {typeLabel} ·{' '}
                            {formatTzs(entry.amountTzs)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {code
                              ? categoryLabelForCode(code, entry.entryType)
                              : '—'}
                          </p>
                          {entry.description ? (
                            <p className="text-sm">{entry.description}</p>
                          ) : null}
                        </div>
                        {canMutate ? (
                          <div className="flex gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Edit entry"
                              onClick={() => {
                                setEntryMode('edit');
                                setEditEntry(entry);
                                setEntryDialogOpen(true);
                              }}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Remove entry"
                              onClick={() => setRemoveTarget(entry)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}

              {totalPages > 1 ? (
                <Pagination className="mt-4">
                  <PaginationContent>
                    <PaginationItem>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                    </PaginationItem>
                    <PaginationItem>
                      <span className="px-2 text-sm text-muted-foreground">
                        Page {page} of {totalPages} ({total} entries)
                      </span>
                    </PaginationItem>
                    <PaginationItem>
                      <Select
                        value={String(pageSize)}
                        onValueChange={(v) => setPageSize(Number(v))}
                      >
                        <SelectTrigger className="h-8 w-[100px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PAGE_SIZE_OPTIONS.map((size) => (
                            <SelectItem key={size} value={String(size)}>
                              {size} / page
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </PaginationItem>
                    <PaginationItem>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= totalPages}
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
                      >
                        Next
                      </Button>
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              ) : null}
            </CardContent>
          </Card>
        </>
      ) : null}

      <CashbookEntryDialog
        open={entryDialogOpen}
        onOpenChange={setEntryDialogOpen}
        mode={entryMode}
        entryId={editEntry?.id}
        initialValues={
          editEntry ? toCashbookEntryInitial(editEntry) : undefined
        }
        onSaved={reloadAll}
      />

      <CashbookOpeningBalanceDialog
        open={openingDialogOpen}
        onOpenChange={setOpeningDialogOpen}
        currentBalanceTzs={summary?.openingBalanceTzs ?? 0}
        onSaved={reloadAll}
      />

      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Remove this entry?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone. The combined balance will be recalculated.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleRemove()}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardPage>
  );
}

function SummaryRow({
  label,
  value,
  hint,
  emphasis,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className="rounded-md border bg-muted/30 p-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={emphasis ? 'text-lg font-semibold' : 'font-medium'}>{value}</p>
      {hint}
    </div>
  );
}