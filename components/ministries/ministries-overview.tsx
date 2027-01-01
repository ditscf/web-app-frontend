'use client';

import { Activity, BookOpen, CalendarDays, Camera, Crown, Megaphone, Mic, Music, UserRound, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { AuthenticatedCoverImage } from '@/components/media/authenticated-cover-image';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  useCurrentActor,
  useRefreshCurrentActor,
} from '@/components/auth/current-actor-provider';
import { EmptyState, ErrorState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { AppointLeaderDialog } from '@/components/ministries/appoint-leader-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  listMinistryLeaders,
  listOwnMinistries,
  type LeaderAppointment,
  type MinistryLeaders,
  type MinistryWithLeader,
} from '@/lib/api/ministries';
import {
  canAppointMinistryLeaders,
  canViewMinistryLeaders,
  canViewMinistryMembers,
} from '@/lib/auth/access';
import { YEAR_STATUS_LABELS } from '@/lib/auth/responsibility-labels';
import { cn } from '@/lib/utils';

type LeadersState =
  | { status: 'loading' }
  | { status: 'ready'; data: MinistryLeaders }
  | { status: 'forbidden'; message: string }
  | { status: 'error'; message: string };

const sinceFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

const ministryStyles = new Map<string, { icon: typeof UsersRound; color: string; photo: string }>([
  ['Dancers', { icon: Activity, color: '#0c203b', photo: '/ministries/dancers.webp' }],
  ['Evangelists', { icon: Megaphone, color: '#214ac1', photo: '/ministries/evangelists.webp' }],
  ['Instrumentalists', { icon: Music, color: '#10695d', photo: '/ministries/instrumentalists.webp' }],
  ['Media Team', { icon: Camera, color: '#78305e', photo: '/ministries/media.webp' }],
  ['Praise Team', { icon: Mic, color: '#a54c0a', photo: '/ministries/praise.webp' }],
  ['Teachers of the Word', { icon: BookOpen, color: '#344e88', photo: '/ministries/teachers.webp' }],
]);

function SummaryStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof UsersRound;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card className={cn('p-5', dashboardCardClassName)}>
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Icon size={20} aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="text-2xl leading-tight font-bold tabular-nums text-foreground">{value}</p>
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
        </div>
      </div>
    </Card>
  );
}

function MinistryCardSkeleton() {
  return (
    <Card className={cn('h-full gap-0 overflow-hidden p-0', dashboardCardClassName)}>
      <div className="aspect-[2.4] bg-muted motion-safe:animate-pulse" />
      <div className="m-5 h-4 w-2/3 bg-muted motion-safe:animate-pulse" />
    </Card>
  );
}

function getAppointedMessage({
  ministry,
  leader,
  replaced,
  joinedMinistry,
}: LeaderAppointment) {
  const details = [
    replaced
      ? `They replace ${replaced.firstName} ${replaced.lastName}, who stays a member.`
      : null,
    joinedMinistry ? `They are now also a member of ${ministry.name}.` : null,
  ].filter((detail) => detail !== null);

  return {
    title: `${leader.firstName} ${leader.lastName} now leads ${ministry.name}`,
    description: details.length > 0 ? details.join(' ') : undefined,
  };
}

export function MinistriesOverview() {
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const isAllowed = canViewMinistryLeaders(actor);
  const canAppoint = canAppointMinistryLeaders(actor);
  const leadsAMinistry = actor.responsibilities.ministryLeadership !== null;
  const ministriesGridHint = canAppoint
    ? 'Open a ministry you oversee to manage members, or appoint a leader where needed.'
    : leadsAMinistry
      ? 'Open your ministry to manage members and see who serves with you.'
      : 'See who leads each ministry this fellowship year.';
  const [leadersState, setLeadersState] = useState<LeadersState>({
    status: 'loading',
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [ownMinistryIds, setOwnMinistryIds] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [appointTarget, setAppointTarget] = useState<MinistryWithLeader | null>(
    null,
  );

  useEffect(() => {
    if (!isAllowed) return;
    let isActive = true;

    listOwnMinistries()
      .then(({ ministries }) => {
        if (isActive)
          setOwnMinistryIds(
            new Set(ministries.map((item) => item.ministry.id)),
          );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        if (toApiError(error).kind === 'unauthenticated') return;
        setOwnMinistryIds(new Set());
      });

    listMinistryLeaders()
      .then((data) => {
        if (isActive) setLeadersState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (apiError.kind === 'forbidden') {
          setLeadersState({ status: 'forbidden', message: apiError.message });
          return;
        }
        setLeadersState({
          status: 'error',
          message: getUserFacingMessage(error),
        });
      });

    return () => {
      isActive = false;
    };
  }, [isAllowed, loadAttempt]);

  const ministries =
    leadersState.status === 'ready' ? leadersState.data.ministries : [];
  const operativeYear =
    leadersState.status === 'ready' ? leadersState.data.operativeYear : null;
  const yearIsOpen = operativeYear?.status === 'OPEN';

  const withLeader = ministries.filter((item) => item.leader !== null).length;

  function reloadLeaders() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  function handleRetry() {
    setLeadersState({ status: 'loading' });
    reloadLeaders();
  }

  function handleAppointed(appointment: LeaderAppointment) {
    setAppointTarget(null);
    const { title, description } = getAppointedMessage(appointment);
    toast.success(title, { description });
    reloadLeaders();

    if (appointment.leader.personId !== actor.personId) return;
    refreshActor().catch((error: unknown) => {
      if (toApiError(error).kind === 'unauthenticated') return;
      toast.info(
        'Reload the page to see your new responsibility across the dashboard.',
      );
    });
  }

  function handleRefused() {
    setAppointTarget(null);
    reloadLeaders();
  }

  if (!isAllowed) return <NoAccess />;
  if (leadersState.status === 'forbidden')
    return <NoAccess message={leadersState.message} />;

  const subtitle =
    leadersState.status !== 'ready'
      ? 'The fellowship ministries and their leaders.'
      : operativeYear
        ? `Ministry leaders for ${operativeYear.label}.`
        : 'No fellowship year is open, so no ministry leaders are listed.';

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Ministries"
        title="Fellowship ministries"
        description={subtitle}
        actions={
          operativeYear ? (
            <StatusBadge tone={yearIsOpen ? 'success' : 'warning'}>
              {YEAR_STATUS_LABELS[operativeYear.status]}
            </StatusBadge>
          ) : null
        }
      />

      {leadersState.status === 'ready' && ministries.length > 0 ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SummaryStat icon={UsersRound} label="Ministries" value={String(ministries.length)} hint="Teams across the fellowship" />
          <SummaryStat icon={Crown} label="With a leader" value={String(withLeader)} hint={withLeader === 1 ? '1 ministry is led this year' : `${withLeader} ministries are led this year`} />
          <SummaryStat icon={UserRound} label="Needs a leader" value={String(ministries.length - withLeader)} hint={yearIsOpen ? 'Appoint when the year is open' : 'Appointments resume when the year opens'} />
        </div>
      ) : null}

      {leadersState.status === 'loading' ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status">
          {Array.from({ length: 6 }).map((_, index) => (
            <MinistryCardSkeleton key={index} />
          ))}
          <span className="sr-only">Loading ministries…</span>
        </div>
      ) : null}

      {leadersState.status === 'error' ? (
        <ErrorState message={leadersState.message} onRetry={handleRetry} />
      ) : null}

      {leadersState.status === 'ready' ? (
        <section aria-labelledby="ministries-grid-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="ministries-grid-heading"
                className="text-lg font-bold text-foreground"
              >
                All ministries
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{ministriesGridHint}</p>
            </div>
            {operativeYear ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays size={16} className="text-accent" aria-hidden />
                <span>{operativeYear.label}</span>
              </p>
            ) : null}
          </div>

          {ministries.length > 0 ? (
            <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ministries.map((item, index) => {
                const canOpenMembers = canViewMinistryMembers(
                  actor,
                  item.ministry.id,
                  ownMinistryIds,
                );
                const hasLeader = item.leader !== null;
                const { icon: MinistryIcon, color, photo } = ministryStyles.get(item.ministry.name) ?? { icon: UsersRound, color: '#104366', photo: '/images/events/album-cover.webp' };

                return (
                  <li key={item.ministry.id}>
                    <Card
                      className={cn(
                        'group flex h-full flex-col gap-0 overflow-hidden p-0',
                        dashboardCardClassName,
                      )}
                    >
                        <div style={{ backgroundColor: color }} className="relative isolate flex min-h-32 overflow-hidden flex-col items-start justify-between gap-5 p-4 text-white">
                          {item.ministry.coverStorageKey ? (
                            <AuthenticatedCoverImage
                              storageKey={item.ministry.coverStorageKey}
                              fallbackSrc={photo}
                              alt=""
                              fill
                              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                              className="-z-20 object-cover object-[center_40%]"
                              priority={index < 3}
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element -- static ministry fallback
                            <img
                              src={photo}
                              alt=""
                              className="absolute inset-0 -z-20 size-full object-cover object-[center_40%]"
                            />
                          )}
                          <span aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(110deg, ${color}dd, ${color}30), linear-gradient(to top, #061320d9, transparent 75%)` }} />
                          <span className="grid size-9 place-items-center rounded-lg bg-white/20"><MinistryIcon size={19} aria-hidden /></span>
                          <h3 className="relative text-lg leading-tight font-semibold tracking-tight text-white">
                            {canOpenMembers ? (
                              <Link
                                href={`/dashboard/ministries/${item.ministry.id}`}
                                className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                              >
                                {item.ministry.name}
                              </Link>
                            ) : (
                              item.ministry.name
                            )}
                          </h3>
                        </div>
                      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
                        {hasLeader && item.leader ? (
                          <div className="space-y-1 text-sm text-muted-foreground">
                            <p>
                              Led by{' '}
                              <span className="font-semibold text-foreground">
                                {item.leader.firstName} {item.leader.lastName}
                              </span>
                            </p>
                            <p>
                              {item.leader.fellowshipId} · since{' '}
                              {sinceFormat.format(new Date(item.leader.since))}
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {!hasLeader && yearIsOpen && <StatusBadge tone="warning">Vacant</StatusBadge>}
                            <span>No leader appointed.</span>
                          </div>
                        )}

                        {(canOpenMembers || (canAppoint && operativeYear && yearIsOpen)) && <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-3">
                          {canOpenMembers ? (
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="normal-case tracking-normal"
                            >
                              <Link href={`/dashboard/ministries/${item.ministry.id}`}>
                                View members
                              </Link>
                            </Button>
                          ) : null}
                          {ownMinistryIds.has(item.ministry.id) && <StatusBadge tone="success">Your ministry</StatusBadge>}
                          {canAppoint && operativeYear && yearIsOpen ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="tracking-normal text-accent normal-case hover:bg-accent/10 hover:text-accent"
                              onClick={() => setAppointTarget(item)}
                            >
                              {hasLeader ? 'Replace leader' : 'Appoint leader'}
                            </Button>
                          ) : null}
                        </div>}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title="No ministries listed"
              description="When a fellowship year opens, ministry leadership will appear here."
            />
          )}
        </section>
      ) : null}

      <AppointLeaderDialog
        key={appointTarget?.ministry.id ?? 'closed'}
        target={appointTarget}
        yearLabel={operativeYear?.label ?? ''}
        onClose={() => setAppointTarget(null)}
        onAppointed={handleAppointed}
        onRefused={handleRefused}
      />
    </DashboardPage>
  );
}
