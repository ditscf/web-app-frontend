'use client';

import { useEffect, useState } from 'react';
import { DashboardPage, dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { EmptyState, ErrorState } from '@/components/dashboard/async-state';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { Card } from '@/components/ui/card';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { listAssociateDirectory } from '@/lib/api/associates';
import { getUserFacingMessage } from '@/lib/api/errors';
import { canViewAssociateDirectory } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

export function AssociateDirectoryOverview() {
  const actor = useCurrentActor();
  const allowed = canViewAssociateDirectory(actor);
  const [state, setState] = useState<
    { status: 'loading' } | { status: 'ready'; members: Awaited<ReturnType<typeof listAssociateDirectory>>['members'] } | { status: 'error'; message: string }
  >({ status: 'loading' });

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    listAssociateDirectory()
      .then((result) => {
        if (active) setState({ status: 'ready', members: result.members });
      })
      .catch((error) => {
        if (active) setState({ status: 'error', message: getUserFacingMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [allowed]);

  if (!allowed) return <NoAccess />;

  return (
    <DashboardPage>
      <PageHeader title="Associate members" description="Directory for associate officers." />
      {state.status === 'loading' ? <p className="text-muted-foreground">Loading…</p> : null}
      {state.status === 'error' ? <ErrorState message={state.message} onRetry={() => setState({ status: 'loading' })} /> : null}
      {state.status === 'ready' && state.members.length === 0 ? (
        <EmptyState title="No associates yet" description="Approved associate members will appear here." />
      ) : null}
      {state.status === 'ready' && state.members.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {state.members.map((member) => (
            <li key={member.personId}>
              <Card className={cn('p-4', dashboardCardClassName)}>
                <p className="font-semibold text-foreground">
                  {member.firstName} {member.lastName}
                </p>
                <p className="text-sm text-muted-foreground">ID {member.fellowshipId}</p>
                <p className="text-sm text-muted-foreground">Intake {member.yearOfStudy}</p>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
    </DashboardPage>
  );
}