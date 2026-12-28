'use client';

import { ArrowRight, CalendarDays, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import type { ActorProfile } from '@/lib/api/auth';
import { listEvents, type EventSummary } from '@/lib/api/events';
import { associateOfficeLabel } from '@/lib/auth/associate-office-labels';
import { canManageOwnProfile, hasAssociateLeadership } from '@/lib/auth/access';
import { EVENT_STATUS_LABELS } from '@/lib/auth/responsibility-labels';
import type { ResponsibilityItem } from '@/interfaces/interface';

const panelClass = 'member-home-panel min-w-0 gap-2 border border-border bg-card p-5 ring-0 sm:p-6';

function AssociatePanel({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <Card className={panelClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
        >
          {linkLabel} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {children}
    </Card>
  );
}

function PanelStatus({
  status,
  empty,
}: {
  status: 'loading' | 'error' | 'ready';
  empty: string;
}) {
  return (
    <p
      role={status === 'ready' ? undefined : 'status'}
      className="text-sm text-muted-foreground"
    >
      {status === 'loading' ? 'Loading…' : status === 'error' ? 'Could not load this list.' : empty}
    </p>
  );
}

export function toAssociateResponsibilityItems(actor: ActorProfile): ResponsibilityItem[] {
  if (!actor.operativeYear) return [];
  return actor.responsibilities.associateOffices.map((office) => ({
    key: `associate-${office}`,
    title: associateOfficeLabel(office),
    detail: `Associate fellowship, ${actor.operativeYear!.label}`,
  }));
}

export function AssociateMembershipSummary({ actor }: { actor: ActorProfile }) {
  const isOfficer = hasAssociateLeadership(actor);
  return (
    <section
      aria-label="Membership details"
      className="relative isolate flex min-h-52 flex-col justify-between gap-6 overflow-hidden rounded-[16px] bg-[#0c203b] p-6 text-white sm:p-7"
    >
      <Image
        src="/images/events/album-cover.webp"
        alt=""
        fill
        sizes="(min-width: 1024px) 48vw, 100vw"
        priority
        className="-z-20 object-cover object-center opacity-30"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-[#0c203b] via-[#0c203b]/90 to-[#0c203b]/60"
      />
      <div className="flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-full bg-(--member-gold) text-xl font-bold text-[#0c203b]"
        >
          {actor.firstName.charAt(0)}
          {actor.lastName.charAt(0)}
        </span>
        <div>
          <p className="text-lg font-bold">
            {actor.firstName} {actor.lastName}
          </p>
          <p className="text-sm font-medium text-emerald-300">
            • {isOfficer ? 'Associate officer' : 'Associate'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wide text-slate-300 uppercase">Fellowship ID</p>
          <p className="mt-1 text-4xl font-bold tracking-wide tabular-nums">{actor.fellowshipId}</p>
        </div>
        {canManageOwnProfile(actor) ? (
          <Link
            className="inline-flex items-center gap-2 rounded-[8px] bg-(--member-gold) px-4 py-3 text-sm font-semibold text-[#0c203b] motion-safe:transition-shadow hover:shadow-md"
            href="/associates/dashboard/profile"
          >
            My profile <ArrowRight className="size-4" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

export function AssociateMissionEvents() {
  const [events, setEvents] = useState<
    { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: EventSummary[] }
  >({ status: 'loading' });

  useEffect(() => {
    let current = true;
    void listEvents()
      .then((result) => {
        if (current) setEvents({ status: 'ready', items: result.events });
      })
      .catch(() => {
        if (current) setEvents({ status: 'error' });
      });
    return () => {
      current = false;
    };
  }, []);

  const items = events.status === 'ready' ? events.items : [];

  return (
    <AssociatePanel
      title="Mission & outreach events"
      href="/associates/dashboard/events"
      linkLabel="Browse events"
    >
      {items.length ? (
        <ul className="mt-2 grid gap-2.5 md:grid-cols-2">
          {items.slice(0, 4).map((event) => (
            <li key={event.id}>
              <Link
                href={`/associates/dashboard/events/${event.id}`}
                className="group flex h-full items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-[#e2a54d] focus-visible:outline-2 focus-visible:outline-ring motion-safe:transition-colors"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e2a54d]/15 text-foreground">
                  <CalendarDays className="size-5" aria-hidden />
                </span>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="text-sm font-semibold wrap-anywhere">{event.name}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${event.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-muted-foreground'}`}
                    />
                    {event.status === 'ARCHIVED'
                      ? 'Archived'
                      : EVENT_STATUS_LABELS[event.status]}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid min-h-44 place-content-center justify-items-center gap-3 rounded-2xl bg-muted/70 px-4 py-6 text-center">
          <span className="grid size-10 place-items-center rounded-lg bg-card text-accent">
            <CalendarDays className="size-5" aria-hidden />
          </span>
          <PanelStatus
            status={events.status}
            empty="No mission or outreach events are open this year."
          />
        </div>
      )}
    </AssociatePanel>
  );
}