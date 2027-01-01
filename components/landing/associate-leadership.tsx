'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import type { StaticImageData } from 'next/image';
import { SectionHeader } from '@/components/landing/section-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import {
  fetchPublicAssociateLeadership,
  type PublicAssociateLeadership,
} from '@/lib/api/associates';
import type { AssociateOffice } from '@/lib/auth/access';
import {
  ASSOCIATE_EXECUTIVE_OFFICES,
  associateOfficeDescription,
  associateOfficeLabel,
} from '@/lib/auth/associate-office-labels';
import { cn } from '@/lib/utils';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: PublicAssociateLeadership }
  | { status: 'empty' }
  | { status: 'error' };

type ExecutiveRow = PublicAssociateLeadership['executives'][number];

/** Optional per-office portraits (add paths when photos are ready). */
export type AssociateLeaderImages = Partial<
  Record<AssociateOffice | 'BOARD_MEMBER', StaticImageData | string>
>;

function leaderInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed === 'To be announced') return '—';
  return trimmed
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function LeaderCard({
  name,
  role,
  description,
  imageSrc,
  featured = false,
  isPlaceholder = false,
}: {
  name: string;
  role: string;
  description: string;
  imageSrc?: StaticImageData | string | null;
  featured?: boolean;
  isPlaceholder?: boolean;
}) {
  return (
    <Card
      className={cn(
        'overflow-hidden border border-border text-center shadow-none ring-0',
        isPlaceholder && 'border-dashed bg-muted/20',
      )}
    >
      <div
        className={cn(
          'relative aspect-[4/5] w-full overflow-hidden bg-[#104366]',
          isPlaceholder && 'bg-muted',
        )}
      >
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes={featured ? '(min-width: 768px) 320px, 90vw' : '(min-width: 768px) 240px, 45vw'}
            className="object-cover object-top"
          />
        ) : (
          <span
            className={cn(
              'absolute inset-0 flex items-center justify-center font-bold tracking-tight',
              featured ? 'text-3xl' : 'text-2xl',
              isPlaceholder ? 'text-muted-foreground' : 'text-white',
            )}
          >
            {leaderInitials(name)}
          </span>
        )}
      </div>
      <div className="p-5">
        <p
          className={cn(
            'font-bold',
            isPlaceholder ? 'text-muted-foreground' : 'text-accent',
          )}
        >
          {name}
        </p>
        <CardTitle className="mt-1 text-sm font-semibold tracking-normal normal-case">
          {role}
        </CardTitle>
        {!isPlaceholder ? (
          <CardDescription className="mt-3 text-sm leading-6">
            {description}
          </CardDescription>
        ) : (
          <CardDescription className="mt-3 text-sm leading-6">
            This office will be listed here once appointed.
          </CardDescription>
        )}
      </div>
    </Card>
  );
}

function buildExecutiveMap(executives: ExecutiveRow[]): Map<AssociateOffice, ExecutiveRow> {
  const map = new Map<AssociateOffice, ExecutiveRow>();
  for (const row of executives) {
    if ((ASSOCIATE_EXECUTIVE_OFFICES as readonly string[]).includes(row.office)) {
      map.set(row.office as AssociateOffice, row);
    }
  }
  return map;
}

function ExecutiveSlot({
  office,
  byOffice,
  images,
  featured = false,
}: {
  office: AssociateOffice;
  byOffice: Map<AssociateOffice, ExecutiveRow>;
  images?: AssociateLeaderImages;
  featured?: boolean;
}) {
  const row = byOffice.get(office);
  const role = associateOfficeLabel(office);
  const imageSrc = images?.[office] ?? null;
  if (row) {
    return (
      <LeaderCard
        name={`${row.firstName} ${row.lastName}`}
        role={role}
        description={associateOfficeDescription(office)}
        imageSrc={imageSrc}
        featured={featured}
      />
    );
  }
  return (
    <LeaderCard
      name="To be announced"
      role={role}
      description={associateOfficeDescription(office)}
      imageSrc={imageSrc}
      featured={featured}
      isPlaceholder={!imageSrc}
    />
  );
}

function ExecutiveHierarchy({
  data,
  images,
}: {
  data: PublicAssociateLeadership;
  images?: AssociateLeaderImages;
}) {
  const byOffice = useMemo(() => buildExecutiveMap(data.executives), [data.executives]);
  const boardMembers = data.board.filter((row) => row.office === 'BOARD_MEMBER');

  return (
    <div className="mt-10 space-y-10">
      <div className="mx-auto w-full max-w-sm">
        <ExecutiveSlot office="CHAIRMAN" byOffice={byOffice} images={images} featured />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <ExecutiveSlot office="GENERAL_SECRETARY" byOffice={byOffice} images={images} />
        <ExecutiveSlot office="VICE_CHAIRMAN" byOffice={byOffice} images={images} />
        <ExecutiveSlot office="VICE_GENERAL_SECRETARY" byOffice={byOffice} images={images} />
      </div>

      <div className="mx-auto grid w-full max-w-2xl gap-5 sm:grid-cols-2">
        <ExecutiveSlot office="TREASURER" byOffice={byOffice} images={images} />
        <ExecutiveSlot office="VICE_TREASURER" byOffice={byOffice} images={images} />
      </div>

      {boardMembers.length > 0 ? (
        <div className="border-t border-border pt-10">
          <h3 className="text-center text-lg font-semibold text-foreground">Associate board</h3>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Board members serving alongside associate executives.
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {boardMembers.map((row) => (
              <LeaderCard
                key={`board-${row.fellowshipId}`}
                name={`${row.firstName} ${row.lastName}`}
                role={associateOfficeLabel('BOARD_MEMBER')}
                description={associateOfficeDescription('BOARD_MEMBER')}
                imageSrc={images?.BOARD_MEMBER ?? null}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AssociateLeadership({
  showWhenEmpty = false,
  leaderImages,
}: {
  showWhenEmpty?: boolean;
  leaderImages?: AssociateLeaderImages;
}) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    fetchPublicAssociateLeadership()
      .then((data) => {
        if (!active) return;
        const hasLeaders =
          data.executives.length > 0 || data.board.length > 0;
        setState(hasLeaders ? { status: 'ready', data } : { status: 'empty' });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);

  if (state.status === 'error') {
    return showWhenEmpty ? (
      <section className="bg-muted/40 py-20 md:py-24">
        <div className="mx-auto w-full max-w-6xl px-4 text-center text-muted-foreground">
          <p>Associate leadership is temporarily unavailable. Please try again later.</p>
        </div>
      </section>
    ) : null;
  }

  if (state.status === 'empty') {
    return showWhenEmpty ? (
      <section className="bg-muted/40 py-20 md:py-24">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SectionHeader
            center
            eyebrow="Governance"
            title="Leadership that carries campus service into alumni years"
            text="Associate executives are graduates who once worked and walked with the student fellowship. They steward coordination, welfare, and outreach on behalf of all associates."
            secondaryText="Officer appointments will be listed here once published for the operative year."
          />
          <ExecutiveHierarchy
            data={{ fellowshipYear: null, executives: [], board: [] }}
            images={leaderImages}
          />
        </div>
      </section>
    ) : null;
  }

  if (state.status === 'loading') {
    return (
      <section className="bg-muted/40 py-20 md:py-24">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SectionHeader
            center
            eyebrow="Governance"
            title="Leadership that carries campus service into alumni years"
          />
          <p className="mt-8 text-center text-muted-foreground">Loading leadership…</p>
        </div>
      </section>
    );
  }

  const { data } = state;

  return (
    <section id="associate-leadership" className="bg-muted/40 py-20 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4">
        <SectionHeader
          center
          eyebrow="Governance"
          title="Leadership that carries campus service into alumni years"
          text="These officers are associates who served as student members-now appointed to guide welfare, coordination with student leadership, and alumni participation in fellowship life."
          secondaryText={
            data.fellowshipYear
              ? `Executive line-up for fellowship year ${data.fellowshipYear.label}.`
              : undefined
          }
        />
        <ExecutiveHierarchy data={data} images={leaderImages} />
      </div>
    </section>
  );
}