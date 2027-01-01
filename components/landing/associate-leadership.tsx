'use client';

import Image from 'next/image';
import { useMemo } from 'react';
import type { StaticImageData } from 'next/image';
import { SectionHeader } from '@/components/landing/section-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { AssociateOffice } from '@/lib/auth/access';
import {
  type AssociatePublicLeader,
  associatePublicLeaders,
} from '@/lib/site-content';
import { cn } from '@/lib/utils';

function leaderInitials(name: string): string {
  return name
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
  imageSrc?: StaticImageData;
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
          isPlaceholder && !imageSrc && 'bg-muted',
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
        <p className="font-bold text-accent">{name}</p>
        <CardTitle className="mt-1 text-sm font-semibold tracking-normal normal-case">
          {role}
        </CardTitle>
        <CardDescription className="mt-3 text-sm leading-6">{description}</CardDescription>
      </div>
    </Card>
  );
}

function buildLeaderMap(
  leaders: AssociatePublicLeader[],
): Map<AssociateOffice, AssociatePublicLeader> {
  const map = new Map<AssociateOffice, AssociatePublicLeader>();
  for (const leader of leaders) {
    map.set(leader.office, leader);
  }
  return map;
}

function ExecutiveSlot({
  office,
  byOffice,
  featured = false,
}: {
  office: AssociateOffice;
  byOffice: Map<AssociateOffice, AssociatePublicLeader>;
  featured?: boolean;
}) {
  const leader = byOffice.get(office);
  if (!leader) {
    return null;
  }
  return (
    <LeaderCard
      name={leader.name}
      role={leader.role}
      description={leader.text}
      imageSrc={leader.image}
      featured={featured}
      isPlaceholder={!leader.image}
    />
  );
}

function ExecutiveHierarchy({
  leaders,
}: {
  leaders: AssociatePublicLeader[];
}) {
  const byOffice = useMemo(() => buildLeaderMap(leaders), [leaders]);

  return (
    <div className="mt-10 space-y-10">
      <div className="mx-auto w-full max-w-sm">
        <ExecutiveSlot office="CHAIRMAN" byOffice={byOffice} featured />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <ExecutiveSlot office="GENERAL_SECRETARY" byOffice={byOffice} />
        <ExecutiveSlot office="VICE_CHAIRMAN" byOffice={byOffice} />
        <ExecutiveSlot office="VICE_GENERAL_SECRETARY" byOffice={byOffice} />
      </div>

      <div className="mx-auto grid w-full max-w-2xl gap-5 sm:grid-cols-2">
        <ExecutiveSlot office="TREASURER" byOffice={byOffice} />
        <ExecutiveSlot office="VICE_TREASURER" byOffice={byOffice} />
      </div>
    </div>
  );
}

export function AssociateLeadership() {
  return (
    <section id="associate-leadership" className="bg-muted/40 py-20 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4">
        <SectionHeader
          center
          eyebrow="Governance"
          title="Leadership that carries campus service into alumni years"
          text="These officers are associates who served as student members—now leading welfare, coordination with student leadership, and alumni participation in fellowship life."
        />
        <ExecutiveHierarchy leaders={associatePublicLeaders} />
      </div>
    </section>
  );
}