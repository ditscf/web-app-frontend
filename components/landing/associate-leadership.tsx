'use client';

import { useEffect, useState } from 'react';
import { SectionHeader } from '@/components/landing/section-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import {
  fetchPublicAssociateLeadership,
  type PublicAssociateLeadership,
} from '@/lib/api/associates';
import { associateOfficeLabel } from '@/lib/auth/associate-office-labels';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: PublicAssociateLeadership }
  | { status: 'empty' }
  | { status: 'error' };

function LeaderCard({
  name,
  role,
}: {
  name: string;
  role: string;
}) {
  return (
    <Card className="overflow-hidden border border-border text-center shadow-none ring-0">
      <div className="flex h-36 items-center justify-center bg-[#104366] px-4 text-white">
        <span className="text-2xl font-bold tracking-tight">
          {name
            .split(/\s+/)
            .map((part) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </span>
      </div>
      <div className="p-5">
        <p className="font-bold text-accent">{name}</p>
        <CardTitle className="mt-1 text-sm font-semibold tracking-normal normal-case">
          {role}
        </CardTitle>
        <CardDescription className="mt-3 text-sm leading-6">
          Serving DIT alumni and friends of the fellowship.
        </CardDescription>
      </div>
    </Card>
  );
}

export function AssociateLeadership() {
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

  if (state.status === 'empty' || state.status === 'error') {
    return null;
  }

  if (state.status === 'loading') {
    return (
      <section className="bg-muted/40 py-20 md:py-24">
        <div className="mx-auto w-full max-w-6xl px-4">
          <SectionHeader
            center
            eyebrow="Associate fellowship"
            title="Alumni leadership"
          />
          <p className="mt-8 text-center text-muted-foreground">Loading leadership…</p>
        </div>
      </section>
    );
  }

  const { data } = state;
  const boardAssociate = data.board.filter((row) => row.office === 'BOARD_MEMBER');
  const fellowshipChair = data.board.find((row) => row.office === 'FELLOWSHIP_CHAIRMAN');
  const cards = [
    ...data.executives.map((row) => ({
      key: `${row.office}-${row.fellowshipId}`,
      name: `${row.firstName} ${row.lastName}`,
      role: associateOfficeLabel(row.office),
    })),
    ...boardAssociate.map((row) => ({
      key: `board-${row.fellowshipId}`,
      name: `${row.firstName} ${row.lastName}`,
      role: associateOfficeLabel('BOARD_MEMBER'),
    })),
    ...(fellowshipChair
      ? [
          {
            key: `fc-${fellowshipChair.fellowshipId}`,
            name: `${fellowshipChair.firstName} ${fellowshipChair.lastName}`,
            role: associateOfficeLabel('FELLOWSHIP_CHAIRMAN'),
          },
        ]
      : []),
  ];

  return (
    <section id="associate-leadership" className="bg-muted/40 py-20 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4">
        <SectionHeader
          center
          eyebrow="Associate fellowship"
          title="Alumni who lead alongside the student fellowship"
          text={
            data.fellowshipYear
              ? `Associate officers for ${data.fellowshipYear.label}.`
              : undefined
          }
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <LeaderCard key={card.key} name={card.name} role={card.role} />
          ))}
        </div>
      </div>
    </section>
  );
}