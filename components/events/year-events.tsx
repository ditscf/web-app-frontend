'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { EmptyState, ErrorState, LoadingState } from '@/components/dashboard/async-state';
import { DashboardPage } from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { EventPhotoCard } from '@/components/events/event-photo-card';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { listEventsForYear, type YearEvents } from '@/lib/api/events';
import { canViewEvents } from '@/lib/auth/access';
import { YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: YearEvents }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

export function YearEvents({ yearId }: { yearId: string }) {
  const actor = useCurrentActor();
  const isAllowed = canViewEvents(actor);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isAllowed) return;
    let current = true;
    void listEventsForYear(yearId)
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
    return () => {
      current = false;
    };
  }, [isAllowed, loadAttempt, yearId]);

  if (!isAllowed) return <NoAccess />;
  if (state.status === 'forbidden') return <NoAccess message={state.message} />;

  const year = state.status === 'ready' ? state.data.fellowshipYear : null;
  const events = state.status === 'ready' ? state.data.events : [];

  return (
    <DashboardPage>
      <PageHeader
        leading={
          <Link href="/dashboard/history" className="text-sm font-semibold text-accent hover:underline">
            All years
          </Link>
        }
        title={year ? `Events for ${year.label}` : 'Year events'}
        description={
          year?.status === 'ARCHIVED'
            ? 'This year is archived. Records are read-only.'
            : year?.status === 'CLOSED'
              ? 'This year is closed. Records are read-only except for Chairman corrections elsewhere.'
              : 'Events for this fellowship year.'
        }
        actions={
          year ? (
            <StatusBadge tone={year.status === 'OPEN' ? 'success' : 'warning'}>
              {year.status === 'ARCHIVED' ? 'Archived' : YEAR_STATUS_LABELS[year.status]}
            </StatusBadge>
          ) : null
        }
      />
      {state.status === 'loading' ? <LoadingState label="Loading events" /> : null}
      {state.status === 'error' ? (
        <ErrorState
          message={state.message}
          onRetry={() => {
            setState({ status: 'loading' });
            setLoadAttempt((attempt) => attempt + 1);
          }}
        />
      ) : null}
      {state.status === 'ready' && events.length === 0 ? (
        <EmptyState title="No events listed" description="No events were recorded for this year." />
      ) : null}
      {events.length > 0 ? (
        <ul aria-label="Year events" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event, index) => (
            <li key={event.id} className="min-w-0">
              <EventPhotoCard event={event} index={index} />
            </li>
          ))}
        </ul>
      ) : null}
    </DashboardPage>
  );
}
