'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ContactRound } from 'lucide-react';
import { useAdminSession } from '@/components/admin/admin-session';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getUserFacingMessage } from '@/lib/api/errors';
import {
  getOperatorMemberSummary,
  getOperatorYear,
  type OperatorYearDetail,
} from '@/lib/api/operator';
import {
  FELLOWSHIP_OFFICE_LABELS,
  FELLOWSHIP_YEAR_STATUS_LABELS,
} from '@/lib/auth/responsibility-labels';

export function AdminOverview() {
  const { selectedYear, yearStatus } = useAdminSession();
  const [detail, setDetail] = useState<OperatorYearDetail | null>(null);
  const [memberTotal, setMemberTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    void getOperatorMemberSummary()
      .then((summary) => {
        if (current) setMemberTotal(summary.total);
      })
      .catch(() => {
        if (current) setMemberTotal(null);
      });
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedYear) {
      setDetail(null);
      return;
    }
    let current = true;
    setError(null);
    void getOperatorYear(selectedYear.id)
      .then((next) => {
        if (current) setDetail(next);
      })
      .catch((caught: unknown) => {
        if (current) setError(getUserFacingMessage(caught));
      });
    return () => {
      current = false;
    };
  }, [selectedYear]);

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Super admin"
        title="Fellowship overview"
        description="Read-only view of the selected year. Officers still run membership and offerings."
        actions={
          yearStatus.canOpenYear ? (
            <Button asChild>
              <Link href="/admin/open-year">Open next year</Link>
            </Button>
          ) : null
        }
      />

      <Card className={dashboardCardClassName}>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <ContactRound size={20} className="text-accent" aria-hidden />
            Member directory
          </CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/members">View roster</Link>
          </Button>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {memberTotal != null ? (
            <p>
              <strong className="text-foreground">{memberTotal}</strong> Active
              Members and Associates on the fellowship roster. Open the directory
              for search, filters, and pending registrations.
            </p>
          ) : (
            <p>Browse the full fellowship roster and pending sign-ups.</p>
          )}
        </CardContent>
      </Card>

      <Card className={dashboardCardClassName}>
        <CardHeader>
          <CardTitle>Current holiday status</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {yearStatus.operativeYear ? (
            <p>
              {yearStatus.operativeYear.label} is{' '}
              {yearStatus.operativeYear.status.toLowerCase()}. Archive that year
              before opening another.
            </p>
          ) : (
            <p>No year is operative. You can open the next year and assign the five offices.</p>
          )}
        </CardContent>
      </Card>

      {!selectedYear ? (
        <Card className={dashboardCardClassName}>
          <CardContent className="py-8 text-sm text-muted-foreground">
            No fellowship year has been opened yet.
          </CardContent>
        </Card>
      ) : error ? (
        <ErrorState message={error} />
      ) : !detail ? (
        <LoadingState label="Loading year" />
      ) : (
        <Card className={dashboardCardClassName}>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>{detail.year.label}</CardTitle>
            <StatusBadge
              tone={
                detail.year.status === 'OPEN'
                  ? 'success'
                  : detail.year.status === 'CLOSED'
                    ? 'warning'
                    : 'neutral'
              }
            >
              {FELLOWSHIP_YEAR_STATUS_LABELS[detail.year.status]}
            </StatusBadge>
          </CardHeader>
          <CardContent>
            {detail.officers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No officers recorded for this year.</p>
            ) : (
              <ul className="divide-y divide-border">
                {detail.officers.map((officer) => (
                  <li
                    key={officer.office}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <span className="text-sm text-muted-foreground">
                      {FELLOWSHIP_OFFICE_LABELS[officer.office]}
                    </span>
                    <span className="text-sm font-medium">
                      {officer.firstName} {officer.lastName}
                      {officer.fellowshipId ? ` · ${officer.fellowshipId}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </DashboardPage>
  );
}
