'use client';

import { useGreeting } from '@/hooks/use-greeting';

import { HomeEvents, HomeMinistries, MembershipSummary } from '@/components/dashboard/member-home';
import { hasLeadershipResponsibilities } from '@/lib/auth/access';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { DashboardPage } from '@/components/dashboard/dashboard-page';
import { NeedsAttention } from '@/components/dashboard/needs-attention';
import type { ActorProfile } from '@/lib/api/auth';
import {
  EVENT_ROLE_LABELS,
  EVENT_STATUS_LABELS,
  FELLOWSHIP_OFFICE_LABELS,
} from '@/lib/auth/responsibility-labels';
import type { ResponsibilityItem } from '@/interfaces/interface';

function toResponsibilityItems({
  operativeYear,
  responsibilities,
}: ActorProfile): ResponsibilityItem[] {
  if (!operativeYear) return [];

  const officeItems = responsibilities.offices.map((office) => ({
    key: `office-${office}`,
    title: FELLOWSHIP_OFFICE_LABELS[office],
    detail: `Fellowship office, ${operativeYear.label}`,
  }));

  const { ministryLeadership } = responsibilities;
  const ministryItems = ministryLeadership
    ? [
        {
          key: `ministry-${ministryLeadership.ministry.id}`,
          title: 'Ministry Leader',
          detail: ministryLeadership.ministry.name,
        },
      ]
    : [];

  const eventItems = responsibilities.eventRoles.map(({ role, event }) => ({
    key: `event-${event.id}`,
    title: EVENT_ROLE_LABELS[role],
    detail: `${event.name} (${EVENT_STATUS_LABELS[event.status]})`,
  }));

  return [...officeItems, ...ministryItems, ...eventItems];
}

export function HomeOverview() {
  const greeting = useGreeting();
  const actor = useCurrentActor();


  const { operativeYear } = actor;
  const responsibilityItems = toResponsibilityItems(actor);


  return (
    <DashboardPage>
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-[2.5rem]">{greeting}, {actor.firstName}</h1>
        <p className="mt-1 text-muted-foreground">Here is your fellowship at a glance.</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <MembershipSummary actor={actor} />
        <section className="rounded-[16px] border border-border bg-card p-6 text-card-foreground">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Your responsibilities</h2>
            <span className="text-sm text-muted-foreground">{operativeYear?.label}</span>
          </header>
          {responsibilityItems.length ? (
            <ul className="mt-4 grid gap-2">
              {responsibilityItems.map((item) => (
                <li key={item.key} className="rounded-[12px] bg-muted px-4 py-4">
                  <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{item.title}</p>
                  <p className="mt-1 text-xl font-bold">{item.detail}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-muted-foreground">No responsibilities this year.</p>}
        </section>
      </div>
      <HomeEvents key={operativeYear?.id} />
      {hasLeadershipResponsibilities(actor) ? <NeedsAttention /> : <HomeMinistries actor={actor} />}
    </DashboardPage>
  );
}
