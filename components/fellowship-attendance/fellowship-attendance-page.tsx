'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { FellowshipDailyAttendanceChart } from '@/components/fellowship-attendance/fellowship-daily-attendance-chart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getFellowshipAttendanceSeries,
  listFellowshipSessions,
  recordDailyFellowshipAttendance,
  removeFellowshipSession,
  updateFellowshipSession,
  type FellowshipAttendanceSeriesPoint,
  type FellowshipAttendanceSession,
} from '@/lib/api/fellowship-attendance';
import {
  canManageFellowshipAttendance,
  canViewFellowshipAttendance,
} from '@/lib/auth/access';

function formatHeldOn(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function parseCount(value: string): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

type EditCounts = { menCount: string; womenCount: string };

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export function FellowshipAttendancePage() {
  const actor = useCurrentActor();
  const [sessions, setSessions] = useState<FellowshipAttendanceSession[]>([]);
  const [seriesPoints, setSeriesPoints] = useState<FellowshipAttendanceSeriesPoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeriesLoading, setIsSeriesLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCounts, setEditCounts] = useState<EditCounts>({ menCount: '', womenCount: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const canView = actor && canViewFellowshipAttendance(actor);
  const canManage = actor && canManageFellowshipAttendance(actor);

  const reloadList = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const data = await listFellowshipSessions({ page, pageSize });
      setSessions(data.sessions);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      if (data.totalPages > 0 && page > data.totalPages) {
        setPage(data.totalPages);
      }
    } catch (cause) {
      setError(getUserFacingMessage(toApiError(cause)));
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize]);

  const reloadSeries = useCallback(async () => {
    setIsSeriesLoading(true);
    try {
      const data = await getFellowshipAttendanceSeries();
      setSeriesPoints(data.points);
    } catch (cause) {
      toast.error("We couldn't load the chart", {
        description: getUserFacingMessage(toApiError(cause)),
      });
    } finally {
      setIsSeriesLoading(false);
    }
  }, []);

  const reloadAll = useCallback(async () => {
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

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(page * pageSize, total);
  const canPrevious = page > 1;
  const canNext = totalPages > 0 && page < totalPages;

  function handlePageSizeChange(nextPageSize: number): void {
    setPageSize(nextPageSize);
    setPage(1);
  }

  if (!actor || !canView) {
    return <NoAccess />;
  }

  async function handleRecord(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!canManage) return;
    const form = new FormData(event.currentTarget);
    const heldOn = String(form.get('heldOn') ?? '');
    const menCount = parseCount(String(form.get('menCount') ?? ''));
    const womenCount = parseCount(String(form.get('womenCount') ?? ''));
    if (menCount === null || womenCount === null) {
      toast.error('Enter valid headcounts for men and women.');
      return;
    }
    try {
      await recordDailyFellowshipAttendance({ heldOn, menCount, womenCount });
      toast.success('Attendance recorded');
      setPage(1);
      await reloadAll();
      event.currentTarget.reset();
    } catch (cause) {
      toast.error(getUserFacingMessage(toApiError(cause)));
    }
  }

  async function handleSaveEdit(sessionId: string): Promise<void> {
    if (!canManage) return;
    const menCount = parseCount(editCounts.menCount);
    const womenCount = parseCount(editCounts.womenCount);
    if (menCount === null || womenCount === null) {
      toast.error('Enter valid headcounts for men and women.');
      return;
    }
    try {
      await updateFellowshipSession(sessionId, { menCount, womenCount });
      toast.success('Counts updated');
      setEditingId(null);
      await reloadAll();
    } catch (cause) {
      toast.error(getUserFacingMessage(toApiError(cause)));
    }
  }

  return (
    <DashboardPage>
      <PageHeader
        title="Fellowship attendance"
        description="Daily prayer headcounts for the operative year. GS or VGS records how many men and women attended each service."
      />

      {error ? (
        <ErrorState message={error} onRetry={() => void reloadAll()} />
      ) : (
        <div className="space-y-6">
          <FellowshipDailyAttendanceChart points={seriesPoints} isLoading={isSeriesLoading} />

          {canManage ? (
            <Card className={dashboardCardClassName}>
              <CardHeader>
                <CardTitle className="text-base">Record attendance</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
                  onSubmit={handleRecord}
                >
                  <div className="space-y-1">
                    <Label htmlFor="heldOn">Service date</Label>
                    <Input id="heldOn" name="heldOn" type="date" required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="menCount">Men present</Label>
                    <Input
                      id="menCount"
                      name="menCount"
                      type="number"
                      min={0}
                      max={10000}
                      required
                      placeholder="e.g. 18"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="womenCount">Women present</Label>
                    <Input
                      id="womenCount"
                      name="womenCount"
                      type="number"
                      min={0}
                      max={10000}
                      required
                      placeholder="e.g. 24"
                    />
                  </div>
                  <Button type="submit" className="lg:mb-0">
                    Save
                  </Button>
                </form>
                <p className="text-muted-foreground mt-3 text-xs">
                  Saving again for the same date replaces the men and women counts for that day.
                </p>
              </CardContent>
            </Card>
          ) : null}

          <Card className={dashboardCardClassName}>
            <CardHeader>
              <CardTitle className="text-base">Daily records</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <LoadingState label="Loading records" />
              ) : total === 0 ? (
                <p className="text-muted-foreground text-sm">No daily service records yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Men</TableHead>
                        <TableHead className="text-right">Women</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        {canManage ? (
                          <TableHead className="w-40 text-right">Actions</TableHead>
                        ) : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessions.map((session) => {
                        const isEditing = editingId === session.id;
                        return (
                          <TableRow key={session.id}>
                            <TableCell>{formatHeldOn(session.heldOn)}</TableCell>
                            <TableCell className="text-right font-mono">
                              {isEditing ? (
                                <Input
                                  type="number"
                                  min={0}
                                  max={10000}
                                  className="ml-auto w-20 text-right"
                                  value={editCounts.menCount}
                                  onChange={(e) =>
                                    setEditCounts((prev) => ({
                                      ...prev,
                                      menCount: e.target.value,
                                    }))
                                  }
                                />
                              ) : (
                                session.menCount.toLocaleString('en-TZ')
                              )}
                            </TableCell>
                            <TableCell className="text-right font-mono">
                              {isEditing ? (
                                <Input
                                  type="number"
                                  min={0}
                                  max={10000}
                                  className="ml-auto w-20 text-right"
                                  value={editCounts.womenCount}
                                  onChange={(e) =>
                                    setEditCounts((prev) => ({
                                      ...prev,
                                      womenCount: e.target.value,
                                    }))
                                  }
                                />
                              ) : (
                                session.womenCount.toLocaleString('en-TZ')
                              )}
                            </TableCell>
                            <TableCell className="text-right font-mono font-medium">
                              {session.attendeeCount.toLocaleString('en-TZ')}
                            </TableCell>
                            {canManage ? (
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  {isEditing ? (
                                    <>
                                      <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => void handleSaveEdit(session.id)}
                                      >
                                        Save
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setEditingId(null)}
                                      >
                                        Cancel
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          setEditingId(session.id);
                                          setEditCounts({
                                            menCount: String(session.menCount),
                                            womenCount: String(session.womenCount),
                                          });
                                        }}
                                      >
                                        Edit
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={async () => {
                                          try {
                                            await removeFellowshipSession(session.id);
                                            toast.success('Record removed');
                                            await reloadAll();
                                          } catch (cause) {
                                            toast.error(getUserFacingMessage(toApiError(cause)));
                                          }
                                        }}
                                      >
                                        Remove
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}

              {total > 0 ? (
                <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-muted-foreground text-sm">
                    Showing {rangeStart}–{rangeEnd} of {total}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground whitespace-nowrap text-sm">
                        Rows per page
                      </span>
                      <Select
                        value={String(pageSize)}
                        onValueChange={(value) => handlePageSizeChange(Number(value))}
                      >
                        <SelectTrigger
                          className="h-9 w-[4.5rem]"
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
                          <span className="text-muted-foreground px-2 text-sm">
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
        </div>
      )}
    </DashboardPage>
  );
}