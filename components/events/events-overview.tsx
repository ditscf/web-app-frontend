'use client';

import Link from 'next/link';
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
import { listEvents, type EventsList } from '@/lib/api/events';
import { canCreateEvents, canViewEvents, isAssociateMember } from '@/lib/auth/access';
import { YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: EventsList }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

export function EventsOverview({ eventsBasePath = '/dashboard/events' }: { eventsBasePath?: string }) {
  const actor = useCurrentActor();
  const isAssociate = isAssociateMember(actor);
  const isAllowed = canViewEvents(actor);
  const canCreate = canCreateEvents(actor);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isAllowed) return;
    let current = true;

    void listEvents()
      .then((data) => {
        if (current) setState({ status: 'ready', data });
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
  const orderedEvents = events;

  return (
    <DashboardPage>
      <PageHeader
        title="Fellowship events"
        description={
          state.status !== 'ready' ? 'Explore fellowship events.' : operativeYear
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
            {!isAssociate ? (
              <Link
                href="/dashboard/events/mine"
                className="text-sm font-semibold text-accent hover:underline"
              >
                My events
              </Link>
            ) : null}
            {!isAssociate ? (
              <Link
                href="/dashboard/history"
                className="text-sm font-semibold text-accent hover:underline"
              >
                Past years
              </Link>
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
              <EventPhotoCard event={event} index={index} eventsBasePath={eventsBasePath} />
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
