'use client';

import {
  ChevronRight,
  ClipboardCheck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  listPendingApplications,
  PENDING_APPLICATIONS_LIMIT,
} from '@/lib/api/applications';
import { listMinistryLeaders } from '@/lib/api/ministries';
import {
  canAppointMinistryLeaders,
  canReviewApplications,
} from '@/lib/auth/access';
import type { ApprovalCounts } from '@/interfaces/interface';

interface AttentionItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

const APPLICATIONS_PATH = '/dashboard/applications';
const MINISTRIES_PATH = '/dashboard/ministries';

function toApplicationsItem(counts: ApprovalCounts): AttentionItem | null {
  if (counts.pending === 0) return null;
  const label =
    counts.pending === 1 && !counts.isAtLimit
      ? '1 self-registration is waiting for approval'
      : `${counts.isAtLimit ? `${counts.pending}+` : counts.pending} self-registrations are waiting for approval`;
  return {
    key: 'applications-pending',
    label,
    href: APPLICATIONS_PATH,
    icon: ClipboardCheck,
  };
}

function toLeaderlessItem(count: number): AttentionItem | null {
  if (count === 0) return null;
  return {
    key: 'ministries-without-leader',
    label:
      count === 1
        ? '1 ministry has no leader this year'
        : `${count} ministries have no leader this year`,
    href: MINISTRIES_PATH,
    icon: UsersRound,
  };
}

/**
 * Hidden when nothing needs attention. Each count loads on its own, and one that can't be loaded is
 * left out; the home page never shows an error for it.
 */
export function NeedsAttention() {
  const actor = useCurrentActor();
  const showApplications = canReviewApplications(actor);
  const canAppointLeaders = canAppointMinistryLeaders(actor);
  const [approvalCounts, setApprovalCounts] = useState<ApprovalCounts | null>(
    null,
  );
  const [leaderlessCount, setLeaderlessCount] = useState<number | null>(null);

  useEffect(() => {
    if (!showApplications) return;
    let isActive = true;

    listPendingApplications()
      .then((applications) => {
        if (!isActive) return;
        setApprovalCounts({
          pending: applications.length,
          isAtLimit: applications.length >= PENDING_APPLICATIONS_LIMIT,
        });
      })
      .catch(() => {
        if (isActive) setApprovalCounts(null);
      });

    return () => {
      isActive = false;
    };
  }, [showApplications]);

  useEffect(() => {
    if (!canAppointLeaders) return;
    let isActive = true;

    listMinistryLeaders()
      .then(({ operativeYear, ministries }) => {
        if (!isActive) return;
        const isOpen = operativeYear?.status === 'OPEN';
        setLeaderlessCount(
          isOpen
            ? ministries.filter((item) => item.leader === null).length
            : null,
        );
      })
      .catch(() => {
        if (isActive) setLeaderlessCount(null);
      });

    return () => {
      isActive = false;
    };
  }, [canAppointLeaders]);

  const leaderlessItem =
    canAppointLeaders && leaderlessCount !== null
      ? toLeaderlessItem(leaderlessCount)
      : null;
  const applicationItem =
    approvalCounts !== null ? toApplicationsItem(approvalCounts) : null;
  const items = [
    ...(applicationItem ? [applicationItem] : []),
    ...(leaderlessItem ? [leaderlessItem] : []),
  ];
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="needs-attention-heading">
      <div className="mb-4">
        <h2 id="needs-attention-heading" className="text-lg font-bold text-foreground">
          Needs your attention
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Open an item below to review applications or ministry leadership.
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
              <Link
                href={item.href}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center bg-accent/10 text-accent">
                    <item.icon size={20} aria-hidden />
                  </div>
                  <span className="text-sm font-semibold text-foreground">
                    {item.label}
                  </span>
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