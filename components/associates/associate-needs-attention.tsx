'use client';

import { ChevronRight, ClipboardCheck, UserRoundCog, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { Card } from '@/components/ui/card';
import {
  ASSOCIATE_BOARD_SIZE,
  ASSOCIATE_EXECUTIVE_OFFICES,
} from '@/lib/auth/associate-office-labels';
import { associateOfficeLabel } from '@/lib/auth/associate-office-labels';
import {
  canAppointAssociateOfficers,
  canReviewAssociateApplications,
} from '@/lib/auth/access';
import {
  fetchAssociateLeadershipAuthenticated,
  listAssociatePendingApplications,
  type PublicAssociateLeadership,
} from '@/lib/api/associates';
import { PENDING_APPLICATIONS_LIMIT } from '@/lib/api/applications';
import { cn } from '@/lib/utils';

const APPLICATIONS_PATH = '/associates/dashboard/applications';
const OFFICERS_PATH = '/associates/dashboard/officers';

interface AttentionItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

export function AssociateNeedsAttention() {
  const actor = useCurrentActor();
  const showApplications = canReviewAssociateApplications(actor);
  const canAppoint = canAppointAssociateOfficers(actor);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [pendingAtLimit, setPendingAtLimit] = useState(false);
  const [leadership, setLeadership] = useState<PublicAssociateLeadership | null>(null);

  useEffect(() => {
    if (!showApplications) return;
    let active = true;
    listAssociatePendingApplications()
      .then((applications) => {
        if (!active) return;
        setPendingCount(applications.length);
        setPendingAtLimit(applications.length >= PENDING_APPLICATIONS_LIMIT);
      })
      .catch(() => {
        if (active) setPendingCount(null);
      });
    return () => {
      active = false;
    };
  }, [showApplications]);

  useEffect(() => {
    if (!canAppoint) return;
    let active = true;
    fetchAssociateLeadershipAuthenticated()
      .then((data) => {
        if (active) setLeadership(data);
      })
      .catch(() => {
        if (active) setLeadership(null);
      });
    return () => {
      active = false;
    };
  }, [canAppoint]);

  const items: AttentionItem[] = [];

  if (pendingCount !== null && pendingCount > 0) {
    const label =
      pendingCount === 1 && !pendingAtLimit
        ? '1 associate registration is waiting for approval'
        : `${pendingAtLimit ? `${pendingCount}+` : pendingCount} associate registrations are waiting for approval`;
    items.push({
      key: 'associate-applications',
      label,
      href: APPLICATIONS_PATH,
      icon: ClipboardCheck,
    });
  }

  if (canAppoint && actor.operativeYear?.status === 'OPEN' && leadership) {
    const filled = new Set(leadership.executives.map((row) => row.office));
    for (const office of ASSOCIATE_EXECUTIVE_OFFICES) {
      if (!filled.has(office)) {
        items.push({
          key: `vacant-${office}`,
          label: `${associateOfficeLabel(office)} is not appointed yet`,
          href: OFFICERS_PATH,
          icon: UserRoundCog,
        });
      }
    }
    const boardCount = leadership.board.filter((row) => row.office === 'BOARD_MEMBER').length;
    if (boardCount < ASSOCIATE_BOARD_SIZE) {
      const missing = ASSOCIATE_BOARD_SIZE - boardCount;
      items.push({
        key: 'board-seats',
        label:
          missing === 1
            ? '1 associate board seat is still open'
            : `${missing} associate board seats are still open`,
        href: OFFICERS_PATH,
        icon: UserRoundCog,
      });
    }
  }

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="associate-needs-attention-heading">
      <div className="mb-4">
        <h2 id="associate-needs-attention-heading" className="text-lg font-bold text-foreground">
          Needs your attention
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Review registrations or fill open associate leadership roles.
        </p>
      </div>
      <ul className="grid min-w-0 gap-3">
        {items.map((item) => (
          <li key={item.key}>
            <Card
              className={cn(
                'group transition-colors hover:border-accent/40',
                dashboardCardClassName,
              )}
            >
              <Link href={item.href} className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center bg-accent/10 text-accent">
                    <item.icon size={20} aria-hidden />
                  </div>
                  <span className="text-sm font-semibold text-foreground">{item.label}</span>
                </div>
                <ChevronRight
                  size={18}
                  className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}