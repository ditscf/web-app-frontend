'use client';

import { ClipboardCheck, UserPlus, UsersRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { AssistedRegistrationForm } from '@/components/applications/assisted-registration-form';
import { EmptyState, ErrorState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { PageHeader } from '@/components/dashboard/page-header';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  approveApplication,
  listPendingApplications,
  PENDING_APPLICATIONS_LIMIT,
  type PendingApplication,
} from '@/lib/api/applications';
import {
  approveAssociateApplication,
  listAssociatePendingApplications,
} from '@/lib/api/associates';
import {
  getUserFacingMessage,
  toApiError,
  type ApiErrorKind,
} from '@/lib/api/errors';
import {
  canRegisterAssisted,
  canReviewApplications,
  canReviewAssociateApplications,
} from '@/lib/auth/access';
import { yearOfStudyJoinedLabel } from '@/lib/onboarding-options';
import { cn } from '@/lib/utils';

type ListState =
  | { status: 'loading' }
  | { status: 'ready'; applications: PendingApplication[] }
  | { status: 'forbidden'; message: string }
  | { status: 'error'; message: string };

const QUEUE_CHANGED_KINDS: readonly ApiErrorKind[] = [
  'forbidden',
  'not_found',
  'conflict',
];

const submittedFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const birthDateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

function getFullName(application: PendingApplication): string {
  return `${application.applicant.firstName} ${application.applicant.lastName}`;
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof ClipboardCheck;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className={cn('p-5', dashboardCardClassName)}>
      <div className="flex gap-4">
        <div className="flex size-10 shrink-0 items-center justify-center bg-accent/10 text-accent">
          <Icon size={20} aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-1 truncate text-lg font-bold text-foreground">{value}</p>
          {hint ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function ApplicationCardSkeleton() {
  return (
    <Card className={cn('h-full p-6', dashboardCardClassName)}>
      <div className="mb-3 h-0.5 w-10 animate-pulse bg-muted" />
      <div className="h-6 w-1/2 animate-pulse bg-muted" />
      <div className="mt-2 h-4 w-2/3 animate-pulse bg-muted" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-10 animate-pulse bg-muted" />
        ))}
      </div>
    </Card>
  );
}

export function ApplicationsReview({ realm = 'fellowship' }: { realm?: 'fellowship' | 'associate' }) {
  const actor = useCurrentActor();
  const isAssociateRealm = realm === 'associate';
  const isAllowed = isAssociateRealm
    ? canReviewAssociateApplications(actor)
    : canReviewApplications(actor);
  const canRegister = !isAssociateRealm && canRegisterAssisted(actor);
  const [listState, setListState] = useState<ListState>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selected, setSelected] = useState<PendingApplication | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    if (!isAllowed) return;
    let isActive = true;

    (isAssociateRealm ? listAssociatePendingApplications() : listPendingApplications())
      .then((applications) => {
        if (isActive) setListState({ status: 'ready', applications });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (apiError.kind === 'forbidden') {
          setListState({ status: 'forbidden', message: apiError.message });
          return;
        }
        setListState({ status: 'error', message: getUserFacingMessage(error) });
      });

    return () => {
      isActive = false;
    };
  }, [isAllowed, isAssociateRealm, loadAttempt]);

  const queueStats = useMemo(() => {
    if (listState.status !== 'ready') return null;
    const total = listState.applications.length;
    return {
      total,
      isAtLimit: total >= PENDING_APPLICATIONS_LIMIT,
    };
  }, [listState]);

  function reloadList() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  function handleRetry() {
    setListState({ status: 'loading' });
    reloadList();
  }

  function handleDialogOpenChange(isOpen: boolean) {
    if (!isOpen && !isApproving) setSelected(null);
  }

  function handleRegistered() {
    setIsRegistering(false);
    reloadList();
  }

  async function handleConfirmApproval() {
    if (!selected) return;
    const application = selected;

    setIsApproving(true);
    try {
      const result = await (isAssociateRealm
        ? approveAssociateApplication(application.applicationId)
        : approveApplication(application.applicationId));
      toast.success(`${getFullName(application)} is now a member`, {
        description: `Fellowship ID ${result.fellowshipId}. An activation email has been sent.`,
      });
      reloadList();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't record your approval", {
        description: getUserFacingMessage(error),
      });
      if (QUEUE_CHANGED_KINDS.includes(apiError.kind)) reloadList();
    } finally {
      setIsApproving(false);
      setSelected(null);
    }
  }

  if (!isAllowed) return <NoAccess />;
  if (listState.status === 'forbidden')
    return <NoAccess message={listState.message} />;

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Applications"
        title="Registration approvals"
        description={
          isRegistering ? (
            'Register someone you know in person. They become a member immediately.'
          ) : (
            <>
              Self-service sign-ups appear here until you or the other secretary
              approves. Either the General Secretary or the Vice General Secretary
              can approve once; there is no time limit.
            </>
          )
        }
        actions={
          canRegister && !isRegistering ? (
            <Button type="button" size="sm" className="gap-2" onClick={() => setIsRegistering(true)}>
              <UserPlus size={16} aria-hidden />
              Register a member
            </Button>
          ) : isRegistering ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="normal-case tracking-normal"
              onClick={() => setIsRegistering(false)}
            >
              Back to queue
            </Button>
          ) : null
        }
      />

      {isRegistering ? (
        <AssistedRegistrationForm
          onCancel={() => setIsRegistering(false)}
          onRegistered={handleRegistered}
        />
      ) : null}

      {!isRegistering && listState.status === 'ready' && queueStats ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <SummaryStat
            icon={UsersRound}
            label="In queue"
            value={queueStats.isAtLimit ? `${queueStats.total}+` : String(queueStats.total)}
            hint={
              queueStats.isAtLimit
                ? `Showing the oldest ${PENDING_APPLICATIONS_LIMIT} applications`
                : 'Self-service registrations awaiting approval'
            }
          />
          <SummaryStat
            icon={ClipboardCheck}
            label="Your action"
            value={queueStats.total > 0 ? 'Approve when ready' : 'None pending'}
            hint={
              queueStats.total > 0
                ? 'Either secretary can complete each approval'
                : 'New sign-ups will appear here'
            }
          />
        </div>
      ) : null}

      {!isRegistering && listState.status === 'loading' ? (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2" role="status">
          {Array.from({ length: 4 }).map((_, index) => (
            <ApplicationCardSkeleton key={index} />
          ))}
          <span className="sr-only">Loading applications…</span>
        </div>
      ) : null}

      {!isRegistering && listState.status === 'error' ? (
        <ErrorState message={listState.message} onRetry={handleRetry} />
      ) : null}

      {!isRegistering &&
      listState.status === 'ready' &&
      listState.applications.length === 0 ? (
        <EmptyState
          title="Queue is clear"
          description="No self-service registrations are waiting for approval. New sign-ups will appear here."
        />
      ) : null}

      {!isRegistering &&
      listState.status === 'ready' &&
      listState.applications.length > 0 ? (
        <section aria-labelledby="applications-queue-heading">
          <div className="mb-4">
            <h2
              id="applications-queue-heading"
              className="text-lg font-bold text-foreground"
            >
              Pending applications
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review details carefully before approving. Oldest submissions appear
              first.
            </p>
          </div>
          <ul className="grid min-w-0 gap-4 lg:grid-cols-2">
            {listState.applications.map((application) => (
              <li key={application.applicationId}>
                <ApplicationCard
                  application={application}
                  onApprove={() => setSelected(application)}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <AlertDialog
        open={selected !== null}
        onOpenChange={handleDialogOpenChange}
      >
        <AlertDialogContent>
          {selected ? (
            <>
              <AlertDialogTitle>
                Approve {getFullName(selected)}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {getFullName(selected)} becomes an Active Member, receives a
                Fellowship ID, and is emailed an activation notice. This cannot be
                undone.
              </AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isApproving}>
                  Cancel
                </AlertDialogCancel>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleConfirmApproval}
                  disabled={isApproving}
                >
                  {isApproving ? 'Approving...' : 'Approve'}
                </Button>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </DashboardPage>
  );
}

function ApplicationCard({
  application,
  onApprove,
}: {
  application: PendingApplication;
  onApprove: () => void;
}) {
  const { applicant } = application;

  return (
    <Card className={cn('flex h-full flex-col p-6', dashboardCardClassName, 'border-accent/40')}>
      <div className="flex flex-1 flex-col">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-foreground">
            {getFullName(application)}
          </h3>
          <p className="mt-1 break-all text-sm text-muted-foreground">
            {applicant.email}
          </p>
        </div>

        <dl className="mt-4 grid gap-3 border border-border bg-muted/40 p-4 sm:grid-cols-2">
          <Detail label="Phone" value={applicant.phone} />
          <Detail
            label="Date of birth"
            value={birthDateFormat.format(
              new Date(`${applicant.dateOfBirth}T00:00:00Z`),
            )}
          />
          <Detail label="Class" value={applicant.class} />
          <Detail label={yearOfStudyJoinedLabel} value={applicant.yearOfStudy} />
          <Detail label="Course" value={applicant.course} />
          <Detail
            label="Submitted"
            value={submittedFormat.format(new Date(application.submittedAt))}
          />
        </dl>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm text-muted-foreground">
            Self-service registration — awaiting approval
          </p>
          <Button type="button" size="sm" onClick={onApprove} className="min-w-28">
            Approve
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 wrap-break-word text-sm font-semibold text-foreground">
        {value}
      </dd>
    </div>
  );
}