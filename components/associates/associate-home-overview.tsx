'use client';

import { useGreeting } from '@/hooks/use-greeting';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { AssociateNeedsAttention } from '@/components/associates/associate-needs-attention';
import {
  AssociateMembershipSummary,
  AssociateMissionEvents,
  toAssociateResponsibilityItems,
} from '@/components/associates/associate-home';
import { DashboardPage } from '@/components/dashboard/dashboard-page';
import { hasAssociateLeadership } from '@/lib/auth/access';

export function AssociateHomeOverview() {
  const greeting = useGreeting();
  const actor = useCurrentActor();
  const { operativeYear } = actor;
  const responsibilityItems = toAssociateResponsibilityItems(actor);
  const isOfficer = hasAssociateLeadership(actor);

  return (
    <DashboardPage>
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-[2.5rem]">
          {greeting}, {actor.firstName}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {isOfficer
            ? 'Your associate fellowship at a glance.'
            : 'Mission and outreach with the student fellowship — everything else stays on the student dashboard.'}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <AssociateMembershipSummary actor={actor} />
        <section className="rounded-[16px] border border-border bg-card p-6 text-card-foreground">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Your responsibilities</h2>
            <span className="text-sm text-muted-foreground">{operativeYear?.label}</span>
          </header>
          {responsibilityItems.length ? (
            <ul className="mt-4 grid gap-2">
              {responsibilityItems.map((item) => (
                <li key={item.key} className="rounded-[12px] bg-muted px-4 py-4">
                  <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xl font-bold">{item.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              {isOfficer
                ? 'No associate offices on your account for this year.'
                : 'You are not holding an associate office this year. You can still join mission and outreach events.'}
            </p>
          )}
        </section>
      </div>

      <AssociateMissionEvents key={operativeYear?.id} />

      {isOfficer ? <AssociateNeedsAttention /> : null}
    </DashboardPage>
  );
}