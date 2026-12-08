'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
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
import { ArrowLeft, CalendarDays, MapPin, UserRound } from 'lucide-react';
import { AppointCommitteeDialog } from '@/components/events/appoint-committee-dialog';
import { EventContributionsPanel } from '@/components/events/event-contributions';
import { EventSessions } from '@/components/events/event-sessions';
import { FellowshipIdField } from '@/components/ministries/fellowship-id-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  listEventParticipants,
  listEvents,
  lookupEventParticipant,
  removeEventParticipant,
  updateEvent,
  withdrawFromEvent,
  type EventParticipantLookup,
  type EventParticipants,
  type EventRole,
  type EventSummary,
} from '@/lib/api/events';
import {
  canAppointEventCommittee,
  canCloseEvent,
  canCorrectOrArchiveEvent,
  canJoinEvents,
  canManageEventAttendance,
  canManageEventFinances,
  canOperateEvent,
  canViewEventFinances,
  canViewEvents,
} from '@/lib/auth/access';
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

interface EventDetailProps {
  eventId: string;
}

export function EventDetail({ eventId }: EventDetailProps) {
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const [summary, setSummary] = useState<EventSummary | null>(null);
  const [participants, setParticipants] = useState<EventParticipants | null>(null);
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
  const [removeTarget, setRemoveTarget] = useState<{
    fellowshipId: string;
    name: string;
  } | null>(null);
  const [venueDraft, setVenueDraft] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [isSavingDetails, setIsSavingDetails] = useState(false);

  const canView = canViewEvents(actor);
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

  const ownParticipation = useMemo(() => {
    if (!participants) return null;
    return (
      participants.participants.find((row) => row.personId === actor.personId) ??
      null
    );
  }, [participants, actor.personId]);

  const canSelfJoin =
    canJoinEvents(actor) &&
    summary?.status === 'ACTIVE' &&
    ownParticipation === null;

  const canSelfWithdraw =
    canJoinEvents(actor) &&
    summary?.status === 'ACTIVE' &&
    ownParticipation?.joinSource === 'SELF';

  const canMutateAttendance = useMemo(() => {
    if (!summary) return false;
    if (summary.status === 'ACTIVE') return canManageEventAttendance(actor, eventId);
    if (summary.status === 'CLOSED') return canCorrect;
    return false;
  }, [summary, actor, eventId, canCorrect]);

  const canViewFinances = useMemo(() => {
    if (!summary || summary.status === 'ARCHIVED') return false;
    if (summary.status === 'CLOSED') {
      return canViewEventFinances(actor, eventId) || canCorrect;
    }
    return canViewEventFinances(actor, eventId);
  }, [summary, actor, eventId, canCorrect]);

  const canMutateFinances = useMemo(() => {
    if (!summary) return false;
    if (summary.status === 'ACTIVE') return canManageEventFinances(actor, eventId);
    if (summary.status === 'CLOSED') return canCorrect;
    return false;
  }, [summary, actor, eventId, canCorrect]);

  const canEditDetails = canMutateCommitteeParticipants;

  const reload = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [list, participantList] = await Promise.all([
        listEvents(),
        listEventParticipants(eventId),
      ]);
      const found = list.events.find((item) => item.id === eventId) ?? null;
      if (!found) {
        setIsForbidden(true);
        return;
      }
      setSummary(found);
      setParticipants(participantList);
      setNameDraft(found.name);
      setVenueDraft(found.venue ?? '');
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
  }, [eventId]);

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
      await removeEventParticipant(eventId, removeTarget.fellowshipId);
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

  async function handleSaveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!summary) return;
    const name = nameDraft.trim();
    if (!name) {
      toast.error('Enter the event name.');
      return;
    }
    setIsSavingDetails(true);
    try {
      await updateEvent(eventId, {
        name,
        venue: venueDraft.trim() === '' ? null : venueDraft.trim(),
      });
      toast.success('Event details saved');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't save the event", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsSavingDetails(false);
    }
  }

  async function handleClose() {
    try {
      await closeEvent(eventId);
      toast.success('Event closed');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't close the event", {
        description: getUserFacingMessage(error),
      });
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

  if (loadError || !summary || !participants) {
    return (
      <DashboardPage>
        <ErrorState message={loadError ?? 'Event not found.'} onRetry={() => void reload()} />
      </DashboardPage>
    );
  }

  const holderByRole = new Map(
    summary.committee.map((member) => [member.role, member]),
  );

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
            {canClose && summary.status === 'ACTIVE' ? (
              <Button type="button" variant="outline" onClick={() => void handleClose()}>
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

      {canEditDetails ? (
        <Card className={dashboardCardClassName}>
          <CardHeader>
            <CardTitle className="font-semibold tracking-normal normal-case">Event details</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid max-w-xl gap-4" onSubmit={handleSaveDetails}>
              <div className="grid gap-2">
                <Label htmlFor="detail-name">Name</Label>
                <Input
                  id="detail-name"
                  value={nameDraft}
                  onChange={(change) => setNameDraft(change.target.value)}
                  disabled={isSavingDetails}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="detail-venue">Venue</Label>
                <Input
                  id="detail-venue"
                  value={venueDraft}
                  onChange={(change) => setVenueDraft(change.target.value)}
                  disabled={isSavingDetails}
                />
              </div>
              <Button type="submit" disabled={isSavingDetails} className="w-fit">
                {isSavingDetails ? 'Saving…' : 'Save details'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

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
        <EventSessions
          eventId={eventId}
          eventStatus={summary.status}
          canMutate={canMutateAttendance}
        />
      </div>

      <EventContributionsPanel
        eventId={eventId}
        eventStatus={summary.status}
        canView={canViewFinances}
        canMutate={canMutateFinances}
      />

      <Card className={dashboardCardClassName}>
        <CardHeader>
          <CardTitle className="font-semibold tracking-normal normal-case">Participants</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {canSelfJoin || canSelfWithdraw ? (
            <div className="flex flex-wrap gap-2">
              {canSelfJoin ? (
                <Button type="button" disabled={isJoining} onClick={() => void handleJoin()}>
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
          ) : null}

          {canMutateCommitteeParticipants ? (
            <form className="grid max-w-md gap-3" onSubmit={handleLookupParticipant}>
              <p className="text-sm text-muted-foreground">
                Add a committee participant by Fellowship ID.
              </p>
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
              <Button type="submit" disabled={isLookingUp || isAdding} className="w-fit">
                {isLookingUp ? 'Looking up…' : 'Continue'}
              </Button>
            </form>
          ) : null}

          {participants.participants.length === 0 ? (
            <p className="text-sm text-muted-foreground">No participants yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {participants.participants.map((person) => (
                <li
                  key={person.personId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {person.firstName} {person.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {person.fellowshipId} · {person.membershipStatus} ·{' '}
                      {person.joinSource === 'COMMITTEE' ? 'Committee' : 'Joined'}
                    </p>
                  </div>
                  {canMutateCommitteeParticipants ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setRemoveTarget({
                          fellowshipId: person.fellowshipId,
                          name: `${person.firstName} ${person.lastName}`,
                        })
                      }
                    >
                      Remove
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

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
          <AlertDialogTitle>Add committee participant?</AlertDialogTitle>
          <AlertDialogDescription>
            {confirmCandidate
              ? `Add ${confirmCandidate.firstName} ${confirmCandidate.lastName} (${confirmCandidate.fellowshipId}, ${confirmCandidate.membershipStatus}) as a committee participant?`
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
        open={removeTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Remove participant?</AlertDialogTitle>
          <AlertDialogDescription>
            {removeTarget
              ? `${removeTarget.name} will leave this event.`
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
