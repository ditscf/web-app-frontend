'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { EmptyState, ErrorState, LoadingState } from '@/components/dashboard/async-state';
import { DashboardPage } from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { listOwnEvents, type OwnEvents } from '@/lib/api/events';
import { canViewEvents } from '@/lib/auth/access';
import { EVENT_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: OwnEvents }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

export function MyEvents() {
  const actor = useCurrentActor();
  const isAllowed = canViewEvents(actor);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isAllowed) return;
    let current = true;
    void listOwnEvents()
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
  }, [isAllowed, loadAttempt]);

  if (!isAllowed) return <NoAccess />;
  if (state.status === 'forbidden') return <NoAccess message={state.message} />;

  const events = state.status === 'ready' ? state.data.events : [];

  return (
    <DashboardPage>
      <PageHeader
        title="My events"
        description="Events you joined or were added to, including closed and archived years."
        actions={
          <Link
            href="/dashboard/events"
            className="text-sm font-semibold text-accent hover:underline"
          >
            All fellowship events
          </Link>
        }
      />

      {state.status === 'loading' ? <LoadingState label="Loading your events" /> : null}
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
        <EmptyState
          title="No events yet"
          description="When you join an event, it will appear here."
        />
      ) : null}
      {events.length > 0 ? (
        <ul aria-label="My events" className="grid gap-3">
          {events.map((row) => (
            <li key={row.event.id}>
              <Link
                href={`/dashboard/events/${row.event.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 hover:border-[#e2a54d]"
              >
                <span className="min-w-0">
                  <span className="block font-semibold wrap-anywhere">{row.event.name}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {row.fellowshipYear.label}
                    {row.event.venue ? ` · ${row.event.venue}` : ''}
                    {row.joinSource === 'SELF' ? ' · Joined yourself' : ' · Added by committee'}
                  </span>
                </span>
                <StatusBadge tone={row.event.status === 'ACTIVE' ? 'success' : 'warning'}>
                  {row.event.status === 'ARCHIVED'
                    ? 'Archived'
                    : EVENT_STATUS_LABELS[row.event.status]}
                </StatusBadge>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </DashboardPage>
  );
}
