'use client';

import { DashboardPage } from '@/components/dashboard/dashboard-page';
import { PageHeader } from '@/components/dashboard/page-header';
import { useCurrentActor } from '@/components/auth/current-actor-provider';

export function AssociateHomeOverview() {
  const actor = useCurrentActor();

  return (
    <DashboardPage>
      <PageHeader
        title={`Welcome back, ${actor.firstName}`}
        description="Mission and outreach events are shared with the student fellowship. Other fellowship tools stay on the student dashboard."
      />
    </DashboardPage>
  );
}