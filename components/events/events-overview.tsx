'use client';

import { Plus } from 'lucide-react';
import { EventPhotoCard } from '@/components/events/event-photo-card';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { EmptyState, ErrorState, LoadingState } from '@/components/dashboard/async-state';
import { DashboardPage } from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { CreateEventDialog } from '@/components/events/create-event-dialog';
import { Button } from '@/components/ui/button';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { listEvents, listEventSessions, type EventsList } from '@/lib/api/events';
import { canCreateEvents, canViewEvents } from '@/lib/auth/access';
import { YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: EventsList; sessionDates: Map<string, string> }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

const fellowshipDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Dar_es_Salaam',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function getToday() {
  const parts = fellowshipDate.formatToParts(new Date());
  const part = (type: 'year' | 'month' | 'day') => parts.find((entry) => entry.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function EventsOverview() {
  const actor = useCurrentActor();
  const isAllowed = canViewEvents(actor);
  const canCreate = canCreateEvents(actor);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isAllowed) return;
    let current = true;

    void listEvents()
      .then(async (data) => {
        const today = getToday();
        const activeEvents = data.events.filter(({ status }) => status === 'ACTIVE');
        const schedules = await Promise.allSettled(
          activeEvents.map(async ({ id }) => {
            const { sessions } = await listEventSessions(id);
            const next = sessions.map(({ heldOn }) => heldOn).filter((date) => date >= today).sort()[0];
            return { id, next };
          }),
        );
        const sessionDates = new Map<string, string>();
        for (const schedule of schedules) {
          if (schedule.status === 'fulfilled' && schedule.value.next) {
            sessionDates.set(schedule.value.id, schedule.value.next);
          }
        }
        if (current) setState({ status: 'ready', data, sessionDates });
      })
      .catch((error: unknown) => {
        if (!current) return;
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (apiError.kind === 'forbidden') {
          setState({ status: 'forbidden', message: apiError.message });
          return;
        }
        setState({ status: 'error', message: getUserFacingMessage(error) });
      });
    return () => { current = false; };
  }, [isAllowed, loadAttempt]);

  function reload() {
    setState({ status: 'loading' });
    setLoadAttempt((attempt) => attempt + 1);
  }

  if (!isAllowed) return <NoAccess />;
  if (state.status === 'forbidden') return <NoAccess message={state.message} />;

  const operativeYear = state.status === 'ready' ? state.data.operativeYear : null;
  const events = state.status === 'ready' ? state.data.events : [];
  const yearIsOpen = operativeYear?.status === 'OPEN';
  const sessionDates = state.status === 'ready' ? state.sessionDates : new Map<string, string>();
  const scheduled = events.filter(({ id }) => sessionDates.has(id)).sort((left, right) =>
    (sessionDates.get(left.id) ?? '').localeCompare(sessionDates.get(right.id) ?? ''),
  );
  const orderedEvents = [...scheduled, ...events.filter(({ id }) => !sessionDates.has(id))];

  return (
    <DashboardPage>
      <PageHeader
        title="Fellowship events"
        description={
          state.status !== 'ready' ? 'Explore fellowship events and sessions.' : operativeYear
            ? `Events for ${operativeYear.label}.`
            : 'No fellowship year is open, so no events are listed.'
        }
        actions={
          <>
            {operativeYear ? (
              <StatusBadge tone={yearIsOpen ? 'success' : 'warning'}>
                {YEAR_STATUS_LABELS[operativeYear.status]}
              </StatusBadge>
            ) : null}
            {canCreate ? (
              <Button type="button" onClick={() => setIsCreateOpen(true)}>
                <Plus />
                Create event
              </Button>
            ) : null}
          </>
        }
      />

      {state.status === 'loading' ? <LoadingState label="Loading events" /> : null}

      {state.status === 'error' ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : null}

      {state.status === 'ready' && events.length === 0 ? (
        <EmptyState
          title="No events listed"
          description={
            operativeYear
              ? canCreate
                ? 'Create the first event for this fellowship year.'
                : 'No events are listed for this fellowship year yet.'
              : 'Events appear when a fellowship year is open or closed.'
          }
        />
      ) : null}

      {orderedEvents.length > 0 && (
        <ul aria-label="Fellowship events" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {orderedEvents.map((event, index) => (
            <li key={event.id} className="min-w-0">
              <EventPhotoCard event={event} index={index} nextDate={sessionDates.get(event.id)} />
            </li>
          ))}
        </ul>
      )}

      <CreateEventDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(created) => {
          setIsCreateOpen(false);
          toast.success(`${created.event.name} is ready`);
          reload();
        }}
      />
    </DashboardPage>
  );
}
