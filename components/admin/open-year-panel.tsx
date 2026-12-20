'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAdminSession } from '@/components/admin/admin-session';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { PageHeader } from '@/components/dashboard/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getUserFacingMessage } from '@/lib/api/errors';
import {
  lookupOperatorMember,
  openOperatorYear,
  type OperatorMemberLookup,
} from '@/lib/api/operator';
import { FELLOWSHIP_OFFICE_LABELS } from '@/lib/auth/responsibility-labels';

const OFFICES = [
  'CHAIRMAN',
  'VICE_CHAIRMAN',
  'GENERAL_SECRETARY',
  'VICE_GENERAL_SECRETARY',
  'TREASURER',
] as const;

type Office = (typeof OFFICES)[number];

export function OpenYearPanel() {
  const { yearStatus, refreshYears } = useAdminSession();
  const [yearLabel, setYearLabel] = useState('');
  const [queries, setQueries] = useState<Record<Office, string>>({
    CHAIRMAN: '',
    VICE_CHAIRMAN: '',
    GENERAL_SECRETARY: '',
    VICE_GENERAL_SECRETARY: '',
    TREASURER: '',
  });
  const [confirmed, setConfirmed] = useState<
    Partial<Record<Office, OperatorMemberLookup>>
  >({});
  const [isOpening, setIsOpening] = useState(false);

  async function handleLookup(office: Office) {
    try {
      const member = await lookupOperatorMember(queries[office]);
      setConfirmed((current) => ({ ...current, [office]: member }));
    } catch (error) {
      toast.error(getUserFacingMessage(error));
    }
  }

  async function handleOpen(event: FormEvent) {
    event.preventDefault();
    const officers = OFFICES.map((office) => confirmed[office]);
    if (officers.some((officer) => !officer)) {
      toast.error('Look up and confirm all five officers first.');
      return;
    }
    setIsOpening(true);
    try {
      const result = await openOperatorYear({
        yearLabel,
        officers: OFFICES.map((office) => ({
          office,
          email: confirmed[office]!.email,
        })),
      });
      toast.success(`Fellowship year ${result.year.label} is open.`);
      await refreshYears();
    } catch (error) {
      toast.error(getUserFacingMessage(error));
    } finally {
      setIsOpening(false);
    }
  }

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Super admin"
        title="Open the next fellowship year"
        description="Later years only. Assign five existing Active Members. The first year still uses the operator script."
      />

      <Card className={dashboardCardClassName}>
        <CardContent className="py-5 text-sm">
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

      {yearStatus.canOpenYear ? (
        <form onSubmit={handleOpen}>
          <Card className={dashboardCardClassName}>
            <CardContent className="grid gap-5 py-5">
              <div className="grid gap-2">
                <Label htmlFor="year-label">Year label</Label>
                <Input
                  id="year-label"
                  placeholder="2027/2028"
                  value={yearLabel}
                  onChange={(event) => setYearLabel(event.target.value)}
                  required
                />
              </div>
              {OFFICES.map((office) => (
                <div key={office} className="grid gap-2">
                  <Label htmlFor={`officer-${office}`}>
                    {FELLOWSHIP_OFFICE_LABELS[office]}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      id={`officer-${office}`}
                      placeholder="Email or Fellowship ID"
                      value={queries[office]}
                      onChange={(event) =>
                        setQueries((current) => ({
                          ...current,
                          [office]: event.target.value,
                        }))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleLookup(office)}
                    >
                      Look up
                    </Button>
                  </div>
                  {confirmed[office] ? (
                    <p className="text-sm text-muted-foreground">
                      {confirmed[office]?.firstName} {confirmed[office]?.lastName} ·{' '}
                      {confirmed[office]?.fellowshipId}
                    </p>
                  ) : null}
                </div>
              ))}
              <Button type="submit" disabled={isOpening}>
                {isOpening ? 'Opening…' : 'Open year'}
              </Button>
            </CardContent>
          </Card>
        </form>
      ) : null}
    </DashboardPage>
  );
}
