'use client';

import { UserRoundCog } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppointAssociateOfficerDialog,
  type AppointAssociateOfficerTarget,
} from '@/components/associates/appoint-associate-officer-dialog';
import { useCurrentActor, useRefreshCurrentActor } from '@/components/auth/current-actor-provider';
import { EmptyState, ErrorState } from '@/components/dashboard/async-state';
import { DashboardPage, dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  fetchAssociateLeadershipAuthenticated,
  type PublicAssociateLeadership,
} from '@/lib/api/associates';
import { getUserFacingMessage } from '@/lib/api/errors';
import type { AssociateOffice } from '@/lib/auth/access';
import {
  ASSOCIATE_BOARD_SIZE,
  ASSOCIATE_EXECUTIVE_OFFICES,
  associateOfficeLabel,
} from '@/lib/auth/associate-office-labels';
import { canAppointAssociateOfficers } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: PublicAssociateLeadership }
  | { status: 'error'; message: string };

function holderForOffice(
  data: PublicAssociateLeadership,
  office: AssociateOffice,
): PublicAssociateLeadership['executives'][number] | null {
  const inExecutives = data.executives.find((row) => row.office === office);
  if (inExecutives) return inExecutives;
  if (office === 'BOARD_MEMBER') return null;
  return data.board.find((row) => row.office === office) ?? null;
}

export function AssociateOfficersOverview() {
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const allowed = canAppointAssociateOfficers(actor);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [appointTarget, setAppointTarget] = useState<AppointAssociateOfficerTarget | null>(null);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setLoadAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    fetchAssociateLeadershipAuthenticated()
      .then((data) => {
        if (active) setState({ status: 'ready', data });
      })
      .catch((error) => {
        if (active) setState({ status: 'error', message: getUserFacingMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [allowed, loadAttempt]);

  const boardMembers = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.data.board.filter((row) => row.office === 'BOARD_MEMBER');
  }, [state]);

  const fellowshipChairOnBoard = useMemo(() => {
    if (state.status !== 'ready') return null;
    return state.data.board.find((row) => row.office === 'FELLOWSHIP_CHAIRMAN') ?? null;
  }, [state]);

  function handleAppointed() {
    reload();
    void refreshActor();
  }

  if (!allowed) return <NoAccess />;

  const yearLabel = actor.operativeYear?.label ?? 'the operative year';

  return (
    <DashboardPage>
      <PageHeader
        title="Associate leadership"
        description="Appoint associate officers while the fellowship year is open. The fellowship Chairman sits on the associate board automatically."
      />

      {state.status === 'loading' ? <p className="text-muted-foreground">Loading…</p> : null}
      {state.status === 'error' ? <ErrorState message={state.message} onRetry={reload} /> : null}

      {state.status === 'ready' && !state.data.fellowshipYear ? (
        <EmptyState title="No operative year" description="Leadership appears once a fellowship year is open." />
      ) : null}

      {state.status === 'ready' && state.data.fellowshipYear ? (
        <div className="space-y-8">
          <section className="grid gap-3 sm:grid-cols-2">
            {ASSOCIATE_EXECUTIVE_OFFICES.map((office) => {
              const holder = holderForOffice(state.data, office);
              return (
                <Card key={office} className={cn('p-5', dashboardCardClassName)}>
                  <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                    {associateOfficeLabel(office)}
                  </p>
                  <p className="mt-2 font-semibold text-foreground">
                    {holder
                      ? `${holder.firstName} ${holder.lastName}`
                      : 'Not appointed'}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() =>
                      setAppointTarget({
                        office,
                        currentHolder: holder
                          ? { firstName: holder.firstName, lastName: holder.lastName }
                          : null,
                      })
                    }
                  >
                    <UserRoundCog className="size-4" aria-hidden />
                    {holder ? 'Replace' : 'Appoint'}
                  </Button>
                </Card>
              );
            })}
          </section>

          <section>
            <h2 className="text-lg font-bold text-foreground">Associate board</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Four associate board members plus the fellowship Chairman ({boardMembers.length}/
              {ASSOCIATE_BOARD_SIZE} associate seats filled).
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {boardMembers.map((member) => (
                <li key={member.fellowshipId}>
                  <Card className={cn('p-4', dashboardCardClassName)}>
                    <p className="font-semibold">
                      {member.firstName} {member.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{associateOfficeLabel('BOARD_MEMBER')}</p>
                  </Card>
                </li>
              ))}
              {fellowshipChairOnBoard ? (
                <li>
                  <Card className={cn('p-4', dashboardCardClassName)}>
                    <p className="font-semibold">
                      {fellowshipChairOnBoard.firstName} {fellowshipChairOnBoard.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {associateOfficeLabel('FELLOWSHIP_CHAIRMAN')}
                    </p>
                  </Card>
                </li>
              ) : (
                <li>
                  <Card className={cn('p-4 text-muted-foreground', dashboardCardClassName)}>
                    Fellowship Chairman not set for this year
                  </Card>
                </li>
              )}
            </ul>
            {boardMembers.length < ASSOCIATE_BOARD_SIZE ? (
              <Button
                type="button"
                className="mt-4"
                onClick={() =>
                  setAppointTarget({
                    office: 'BOARD_MEMBER',
                    currentHolder: null,
                  })
                }
              >
                Add board member
              </Button>
            ) : null}
          </section>
        </div>
      ) : null}

      <AppointAssociateOfficerDialog
        key={appointTarget?.office ?? 'closed'}
        target={appointTarget}
        yearLabel={yearLabel}
        onClose={() => setAppointTarget(null)}
        onAppointed={handleAppointed}
        onRefused={() => setAppointTarget(null)}
      />
    </DashboardPage>
  );
}