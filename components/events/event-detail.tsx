'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { toast } from 'sonner';
import {
  useCurrentActor,
  useRefreshCurrentActor,
} from '@/components/auth/current-actor-provider';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { ArrowLeft, CalendarDays, MapPin, UserPlus, UserRound } from 'lucide-react';
import { AddEventGuestDialog } from '@/components/events/add-event-guest-dialog';
import { AppointCommitteeDialog } from '@/components/events/appoint-committee-dialog';
import { EditEventDialog } from '@/components/events/edit-event-dialog';
import {
  EVENT_ATTENDEE_KIND_ALL,
  EVENT_PARTICIPANTS_JOIN_ALL,
  EventParticipantsTable,
} from '@/components/events/event-participants-table';
import { EventUpdates } from '@/components/events/event-updates';
import { FellowshipIdField } from '@/components/ministries/fellowship-id-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  addEventParticipant,
  archiveEvent,
  closeEvent,
  joinEvent,
  getEventParticipantMe,
  listEventParticipants,
  listEvents,
  lookupEventParticipant,
  removeEventGuest,
  removeEventParticipant,
  withdrawFromEvent,
  type EventAttendeeKind,
  type EventParticipant,
  type EventParticipantLookup,
  type EventParticipants,
  type EventParticipantsSortBy,
  type EventParticipantsSortOrder,
  type EventRole,
  type EventSummary,
} from '@/lib/api/events';
import {
  canAppointEventCommittee,
  canCloseEvent,
  canCorrectOrArchiveEvent,
  canJoinEvents,
  canManageEventUpdates,
  canOperateEvent,
  canViewEventParticipantRoster,
  canViewEvents,
} from '@/lib/auth/access';
import { cn } from '@/lib/utils';
import { FELLOWSHIP_ID_LENGTH, fellowshipIdSchema } from '@/lib/validation';

const EVENT_ROLE_LABELS: Record<EventRole, string> = {
  EVENT_CHAIRMAN: 'Event Chairman',
  EVENT_TREASURER: 'Event Treasurer',
  EVENT_SECRETARY: 'Event Secretary',
};

const COMMITTEE_ROLES: EventRole[] = [
  'EVENT_CHAIRMAN',
  'EVENT_TREASURER',
  'EVENT_SECRETARY',
];

const DEFAULT_PARTICIPANTS_PAGE_SIZE = 20;

interface EventDetailProps {
  eventId: string;
}

export function EventDetail({ eventId }: EventDetailProps) {
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const [summary, setSummary] = useState<EventSummary | null>(null);
  const [roster, setRoster] = useState<EventParticipants | null>(null);
  const [ownParticipation, setOwnParticipation] = useState<{
    joinSource: 'SELF' | 'COMMITTEE';
  } | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [joinSourceFilter, setJoinSourceFilter] = useState<string>(
    EVENT_PARTICIPANTS_JOIN_ALL,
  );
  const [attendeeKindFilter, setAttendeeKindFilter] = useState<string>(
    EVENT_ATTENDEE_KIND_ALL,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PARTICIPANTS_PAGE_SIZE);
  const [sortBy, setSortBy] = useState<EventParticipantsSortBy>('lastName');
  const [sortOrder, setSortOrder] = useState<EventParticipantsSortOrder>('asc');
  const hasLoadedRoster = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isForbidden, setIsForbidden] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [appointRole, setAppointRole] = useState<EventRole | null>(null);
  const [fellowshipId, setFellowshipId] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirmCandidate, setConfirmCandidate] = useState<EventParticipantLookup | null>(
    null,
  );
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<
    | { kind: 'member'; fellowshipId: string; name: string }
    | { kind: 'guest'; guestId: string; name: string }
    | null
  >(null);
  const [isAddGuestDialogOpen, setIsAddGuestDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const canView = canViewEvents(actor);
  const canViewParticipantRoster = canViewEventParticipantRoster(actor, eventId);
  const canOperate = canOperateEvent(actor, eventId);
  const canCorrect = canCorrectOrArchiveEvent(actor);
  const canAppoint = canAppointEventCommittee(actor);
  const canClose = canCloseEvent(actor, eventId);

  const canMutateCommitteeParticipants = useMemo(() => {
    if (!summary) return false;
    if (summary.status === 'ACTIVE') return canOperate;
    if (summary.status === 'CLOSED') return canCorrect;
    return false;
  }, [summary, canOperate, canCorrect]);

  const canSelfJoin =
    canJoinEvents(actor) &&
    summary?.status === 'ACTIVE' &&
    ownParticipation === null;

  const canSelfWithdraw =
    canJoinEvents(actor) &&
    summary?.status === 'ACTIVE' &&
    ownParticipation?.joinSource === 'SELF';

  const canMutateUpdates = useMemo(() => {
    if (!summary) return false;
    if (summary.status === 'ACTIVE') return canManageEventUpdates(actor, eventId);
    if (summary.status === 'CLOSED') return canCorrect;
    return false;
  }, [summary, actor, eventId, canCorrect]);

  const canEditDetails = canMutateCommitteeParticipants;

  const loadOwnParticipation = useCallback(async () => {
    try {
      const result = await getEventParticipantMe(eventId);
      setOwnParticipation(
        result.participation
          ? { joinSource: result.participation.joinSource }
          : null,
      );
    } catch {
      setOwnParticipation(null);
    }
  }, [eventId]);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await listEvents();
      const found = list.events.find((item) => item.id === eventId) ?? null;
      if (!found) {
        setIsForbidden(true);
        return;
      }
      setSummary(found);
      await loadOwnParticipation();
      hasLoadedRoster.current = false;
      setLoadAttempt((attempt) => attempt + 1);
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
  }, [eventId, loadOwnParticipation]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQ(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, joinSourceFilter, attendeeKindFilter]);

  useEffect(() => {
    if (!canView || !summary || !canViewParticipantRoster) return;
    let isActive = true;
    const refreshListOnly = hasLoadedRoster.current;
    setListLoading(true);

    listEventParticipants(eventId, {
      q: debouncedQ || undefined,
      joinSource:
        joinSourceFilter === EVENT_PARTICIPANTS_JOIN_ALL
          ? undefined
          : (joinSourceFilter as 'SELF' | 'COMMITTEE'),
      attendeeKind:
        attendeeKindFilter === EVENT_ATTENDEE_KIND_ALL
          ? undefined
          : (attendeeKindFilter as EventAttendeeKind),
      page,
      pageSize,
      sortBy,
      sortOrder,
    })
      .then((participantList) => {
        if (!isActive) return;
        setRoster(participantList);
        hasLoadedRoster.current = true;
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (refreshListOnly) {
          toast.error("We couldn't refresh the participant list", {
            description: getUserFacingMessage(error),
          });
          return;
        }
        setLoadError(getUserFacingMessage(error));
      })
      .finally(() => {
        if (isActive) setListLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [
    canView,
    canViewParticipantRoster,
    summary,
    eventId,
    loadAttempt,
    debouncedQ,
    joinSourceFilter,
    attendeeKindFilter,
    page,
    pageSize,
    sortBy,
    sortOrder,
  ]);

  const handleSortChange = useCallback(
    (
      nextSortBy: EventParticipantsSortBy,
      nextSortOrder: EventParticipantsSortOrder,
    ) => {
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
    searchInput.trim().length > 0 ||
    joinSourceFilter !== EVENT_PARTICIPANTS_JOIN_ALL ||
    attendeeKindFilter !== EVENT_ATTENDEE_KIND_ALL;

  const filteredEmpty =
    debouncedQ.length > 0 ||
    joinSourceFilter !== EVENT_PARTICIPANTS_JOIN_ALL ||
    attendeeKindFilter !== EVENT_ATTENDEE_KIND_ALL;

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedQ('');
    setJoinSourceFilter(EVENT_PARTICIPANTS_JOIN_ALL);
    setAttendeeKindFilter(EVENT_ATTENDEE_KIND_ALL);
    setPage(1);
  }, []);

  useEffect(() => {
    if (!canView) return;
    void reload();
  }, [canView, reload]);

  async function handleLookupParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = fellowshipIdSchema.safeParse(fellowshipId);
    if (!parsed.success) {
      setFieldError(
        parsed.error.issues[0]?.message ??
          `A Fellowship ID has ${FELLOWSHIP_ID_LENGTH} digits.`,
      );
      return;
    }

    setIsLookingUp(true);
    setFieldError(null);
    try {
      const lookedUp = await lookupEventParticipant(eventId, parsed.data);
      setConfirmCandidate(lookedUp);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (
        apiError.kind === 'validation' ||
        apiError.kind === 'not_found' ||
        apiError.kind === 'conflict'
      ) {
        setFieldError(apiError.message);
        return;
      }
      toast.error("We couldn't confirm that Fellowship ID", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsLookingUp(false);
    }
  }

  async function handleConfirmAdd() {
    if (!confirmCandidate || isAdding) return;
    setIsAdding(true);
    try {
      await addEventParticipant(eventId, confirmCandidate.fellowshipId);
      toast.success(
        `${confirmCandidate.firstName} ${confirmCandidate.lastName} added to the committee`,
      );
      setConfirmCandidate(null);
      setFellowshipId('');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (
        apiError.kind === 'validation' ||
        apiError.kind === 'not_found' ||
        apiError.kind === 'conflict'
      ) {
        setFieldError(apiError.message);
        setConfirmCandidate(null);
        return;
      }
      toast.error("We couldn't add that committee member", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsAdding(false);
    }
  }

  async function handleJoin() {
    if (isJoining) return;
    setIsJoining(true);
    try {
      await joinEvent(eventId);
      toast.success('You joined this event');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't join the event", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleWithdraw() {
    if (isJoining) return;
    setIsJoining(true);
    try {
      await withdrawFromEvent(eventId);
      toast.success('You left this event');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't leave the event", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleRemoveConfirm() {
    if (!removeTarget) return;
    try {
      if (removeTarget.kind === 'guest') {
        await removeEventGuest(eventId, removeTarget.guestId);
      } else {
        await removeEventParticipant(eventId, removeTarget.fellowshipId);
      }
      toast.success(`${removeTarget.name} was removed`);
      setRemoveTarget(null);
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't remove that participant", {
        description: getUserFacingMessage(error),
      });
    }
  }

  async function handleCloseConfirm() {
    if (isClosing) return;
    setIsClosing(true);
    try {
      await closeEvent(eventId);
      toast.success('Event closed');
      setIsCloseConfirmOpen(false);
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't close the event", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsClosing(false);
    }
  }

  async function handleArchive() {
    try {
      await archiveEvent(eventId);
      toast.success('Event archived');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't archive the event", {
        description: getUserFacingMessage(error),
      });
    }
  }

  if (!canView || isForbidden) return <NoAccess />;

  if (isLoading) {
    return (
      <DashboardPage>
        <LoadingState label="Loading event" />
      </DashboardPage>
    );
  }

  if (loadError || !summary) {
    return (
      <DashboardPage>
        <ErrorState message={loadError ?? 'Event not found.'} onRetry={() => void reload()} />
      </DashboardPage>
    );
  }

  const holderByRole = new Map(
    summary.committee.map((member) => [member.role, member]),
  );

  const showSelfParticipation = canSelfJoin || canSelfWithdraw;
  const showAddMember = canMutateCommitteeParticipants;
  const showAddGuest = canMutateCommitteeParticipants;
  const showParticipantActions = showSelfParticipation || showAddMember;
  const actionPanelCount = Number(showSelfParticipation) + Number(showAddMember);

  return (
    <DashboardPage>
      <header className="space-y-4">
        <Link href="/dashboard/events" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> All events
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#104366] p-5 text-white sm:p-7">
          <div className="flex min-w-0 items-start gap-4">
            <span className="hidden rounded-xl bg-white/10 p-3 text-[#e2a54d] sm:block"><CalendarDays aria-hidden /></span>
            <div className="min-w-0">
              <h1 className="text-3xl font-bold tracking-tight wrap-anywhere">{summary.name}</h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-white/90"><MapPin className="size-4 shrink-0" aria-hidden />{summary.venue || 'Venue to be announced'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#104366]">{summary.status === 'ACTIVE' ? 'Active' : summary.status === 'CLOSED' ? 'Closed' : 'Archived'}</span>
            {canEditDetails ? (
              <Button
                type="button"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={() => setIsEditDialogOpen(true)}
              >
                Edit
              </Button>
            ) : null}
            {canClose && summary.status === 'ACTIVE' ? (
              <Button
                type="button"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                onClick={() => setIsCloseConfirmOpen(true)}
              >
                Close event
              </Button>
            ) : null}
            {canCorrect && summary.status === 'CLOSED' ? (
              <Button type="button" onClick={() => void handleArchive()}>
                Archive event
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card className={dashboardCardClassName}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-semibold tracking-normal normal-case">Committee</CardTitle>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {COMMITTEE_ROLES.filter((role) => holderByRole.has(role)).length} of {COMMITTEE_ROLES.length} appointed
            </span>
          </CardHeader>
          <CardContent className="grid gap-3">
            {COMMITTEE_ROLES.map((role) => {
              const holder = holderByRole.get(role);
              return (
                <div
                  key={role}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"
                >
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/60 text-muted-foreground">
                    {holder ? <span className="text-sm font-semibold">{holder.firstName.charAt(0)}{holder.lastName.charAt(0)}</span> : <UserRound className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p className="font-medium">{EVENT_ROLE_LABELS[role]}</p>
                    <p className="text-sm text-muted-foreground">
                      {holder
                        ? `${holder.firstName} ${holder.lastName} · ${holder.fellowshipId}`
                        : 'Not appointed'}
                    </p>
                  </div>
                  {canAppoint && summary.status === 'ACTIVE' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAppointRole(role)}
                    >
                      {holder ? 'Replace' : 'Appoint'}
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </CardContent>
        </Card>
        <EventUpdates
          eventId={eventId}
          eventStatus={summary.status}
          canMutate={canMutateUpdates}
        />
      </div>

      <Card className={dashboardCardClassName}>
        <CardHeader className="gap-1">
          <div className="flex items-start justify-between gap-3">
            <div className="grid min-w-0 gap-1">
              <CardTitle className="font-semibold tracking-normal normal-case">
                Participants
              </CardTitle>
              <p className="text-sm font-normal text-muted-foreground">
                Fellowship members and guests on this event (for example mission outreach).
              </p>
            </div>
            {showAddGuest ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Add guest"
                onClick={() => setIsAddGuestDialogOpen(true)}
              >
                <UserPlus className="size-4" aria-hidden />
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-6">
          {showParticipantActions ? (
            <div
              className={cn(
                'grid gap-4',
                actionPanelCount >= 2 ? 'md:grid-cols-2' : 'max-w-xl',
              )}
            >
              {showSelfParticipation ? (
                <section
                  className="flex flex-col gap-4 rounded-xl border border-border bg-muted/15 p-4 sm:p-5"
                  aria-labelledby="event-self-participation-heading"
                >
                  <div className="grid gap-1">
                    <h3
                      id="event-self-participation-heading"
                      className="text-sm font-semibold tracking-normal text-foreground normal-case"
                    >
                      Your participation
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {canSelfJoin
                        ? 'Join while the event is active to appear on the roster.'
                        : 'You are on this event. Withdraw if you can no longer take part.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canSelfJoin ? (
                      <Button
                        type="button"
                        disabled={isJoining}
                        onClick={() => void handleJoin()}
                      >
                        {isJoining ? 'Joining…' : 'Join event'}
                      </Button>
                    ) : null}
                    {canSelfWithdraw ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isJoining}
                        onClick={() => void handleWithdraw()}
                      >
                        {isJoining ? 'Leaving…' : 'Withdraw'}
                      </Button>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {showAddMember ? (
                <section
                  className="flex flex-col gap-4 rounded-xl border border-border bg-muted/15 p-4 sm:p-5"
                  aria-labelledby="event-add-participant-heading"
                >
                  <div className="grid gap-1">
                    <h3
                      id="event-add-participant-heading"
                      className="text-sm font-semibold tracking-normal text-foreground normal-case"
                    >
                      Add member
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Look up an Active Member or Associate by Fellowship ID, then confirm.
                    </p>
                  </div>
                  <form
                    className="grid gap-3"
                    onSubmit={handleLookupParticipant}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <div className="min-w-0 flex-1">
                        <FellowshipIdField
                          id="event-participant-fellowship-id"
                          value={fellowshipId}
                          onValueChange={(value) => {
                            setFellowshipId(value);
                            setFieldError(null);
                          }}
                          error={fieldError}
                          disabled={isLookingUp || isAdding}
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={isLookingUp || isAdding}
                        className="w-full shrink-0 sm:w-auto"
                      >
                        {isLookingUp ? 'Looking up…' : 'Continue'}
                      </Button>
                    </div>
                  </form>
                </section>
              ) : null}
            </div>
          ) : null}

          {canViewParticipantRoster ? (
            <div
              className={cn(
                'min-w-0',
                showParticipantActions && 'border-t border-border pt-6',
              )}
            >
            <EventParticipantsTable
              eventId={eventId}
              eventName={summary.name}
              exportListParams={{
                q: debouncedQ || undefined,
                joinSource:
                  joinSourceFilter === EVENT_PARTICIPANTS_JOIN_ALL
                    ? undefined
                    : (joinSourceFilter as 'SELF' | 'COMMITTEE'),
                attendeeKind:
                  attendeeKindFilter === EVENT_ATTENDEE_KIND_ALL
                    ? undefined
                    : (attendeeKindFilter as EventAttendeeKind),
                sortBy,
                sortOrder,
              }}
              rows={roster?.attendees ?? []}
              total={roster?.total ?? 0}
              page={roster?.page ?? page}
              pageSize={roster?.pageSize ?? pageSize}
              totalPages={roster?.totalPages ?? 0}
              sortBy={sortBy}
              sortOrder={sortOrder}
              searchInput={searchInput}
              joinSourceFilter={joinSourceFilter}
              attendeeKindFilter={attendeeKindFilter}
              hasActiveFilters={hasActiveFilters}
              filteredEmpty={filteredEmpty}
              onSearchInputChange={setSearchInput}
              onJoinSourceFilterChange={setJoinSourceFilter}
              onAttendeeKindFilterChange={(value) => {
                setAttendeeKindFilter(value);
                if (value === 'GUEST') {
                  setJoinSourceFilter(EVENT_PARTICIPANTS_JOIN_ALL);
                }
              }}
              onResetFilters={handleResetFilters}
              isLoading={listLoading}
              canRemove={canMutateCommitteeParticipants}
              isWorking={isAdding || isLookingUp}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
              onSortChange={handleSortChange}
              onRemove={(attendee) => {
                const name = `${attendee.firstName} ${attendee.lastName}`;
                if (attendee.attendeeKind === 'GUEST' && attendee.guestId) {
                  setRemoveTarget({ kind: 'guest', guestId: attendee.guestId, name });
                  return;
                }
                if (attendee.fellowshipId) {
                  setRemoveTarget({
                    kind: 'member',
                    fellowshipId: attendee.fellowshipId,
                    name,
                  });
                }
              }}
            />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <EditEventDialog
        open={isEditDialogOpen}
        eventId={eventId}
        initialName={summary.name}
        initialVenue={summary.venue}
        onClose={() => setIsEditDialogOpen(false)}
        onSaved={reload}
      />

      <AddEventGuestDialog
        open={isAddGuestDialogOpen}
        eventId={eventId}
        onClose={() => setIsAddGuestDialogOpen(false)}
        onAdded={reload}
      />

      <AppointCommitteeDialog
        eventId={eventId}
        eventName={summary.name}
        role={appointRole}
        currentHolder={
          appointRole ? (holderByRole.get(appointRole) ?? null) : null
        }
        onClose={() => setAppointRole(null)}
        onAppointed={async () => {
          setAppointRole(null);
          await refreshActor();
          await reload();
        }}
      />

      <AlertDialog
        open={confirmCandidate !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isAdding) setConfirmCandidate(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Add member to this event?</AlertDialogTitle>
          <AlertDialogDescription>
            {confirmCandidate
              ? `Add ${confirmCandidate.firstName} ${confirmCandidate.lastName} (${confirmCandidate.fellowshipId}, ${confirmCandidate.membershipStatus}) to the roster?`
              : null}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isAdding}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isAdding}
              onClick={(clickEvent) => {
                clickEvent.preventDefault();
                void handleConfirmAdd();
              }}
            >
              {isAdding ? 'Adding…' : 'Add'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={isCloseConfirmOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isClosing) setIsCloseConfirmOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Close this event?</AlertDialogTitle>
          <AlertDialogDescription>
            {summary.name} will move to CLOSED. Members can no longer join or withdraw, and the
            event committee cannot run day-to-day operations. The Vice Chairman may correct
            records before archiving.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isClosing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isClosing}
              onClick={(clickEvent) => {
                clickEvent.preventDefault();
                void handleCloseConfirm();
              }}
            >
              {isClosing ? 'Closing…' : 'Close event'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Remove from roster?</AlertDialogTitle>
          <AlertDialogDescription>
            {removeTarget
              ? `${removeTarget.name} will be removed from this event roster.`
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
