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
import { listYearHistory, type YearHistory } from '@/lib/api/events';
import { canViewEvents } from '@/lib/auth/access';
import { YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: YearHistory }
  | { status: 'error'; message: string }
  | { status: 'forbidden'; message: string };

export function YearHistory() {
  const actor = useCurrentActor();
  const isAllowed = canViewEvents(actor);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!isAllowed) return;
    let current = true;
    void listYearHistory()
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

  const years = state.status === 'ready' ? state.data.years : [];

  return (
    <DashboardPage>
      <PageHeader
        title="Fellowship years"
        description="Open the current year or browse closed and archived records. Archived years are read-only."
      />
      {state.status === 'loading' ? <LoadingState label="Loading years" /> : null}
      {state.status === 'error' ? (
        <ErrorState
          message={state.message}
          onRetry={() => {
            setState({ status: 'loading' });
            setLoadAttempt((attempt) => attempt + 1);
          }}
        />
      ) : null}
      {state.status === 'ready' && years.length === 0 ? (
        <EmptyState title="No years yet" description="Fellowship years will appear here once a year is opened." />
      ) : null}
      {years.length > 0 ? (
        <ul aria-label="Fellowship years" className="grid gap-3">
          {years.map((year) => (
            <li key={year.id}>
              <Link
                href={`/dashboard/history/${year.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 hover:border-[#e2a54d]"
              >
                <span className="font-semibold">{year.label}</span>
                <StatusBadge tone={year.status === 'OPEN' ? 'success' : 'warning'}>
                  {year.status === 'ARCHIVED' ? 'Archived' : YEAR_STATUS_LABELS[year.status]}
                </StatusBadge>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </DashboardPage>
  );
}
