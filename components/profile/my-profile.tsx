'use client';

import {
  Home,
  IdCard,
  PencilLine,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  useCurrentActor,
  useRefreshCurrentActor,
} from '@/components/auth/current-actor-provider';
import { ErrorState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { NoAccess } from '@/components/dashboard/no-access';
import { EmailChangeCard } from '@/components/profile/email-change-card';
import { ProfileEditDialog } from '@/components/profile/profile-edit-dialog';
import { ProfileResidencyDialog } from '@/components/profile/profile-residency-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { yearOfStudyJoinedLabel } from '@/lib/onboarding-options';
import {
  getProfile,
  type Profile,
  type ProfileChanges,
} from '@/lib/api/profile';
import { formatProfileResidency } from '@/lib/residency-display';
import { canManageOwnProfile } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

type ProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: Profile }
  | { status: 'forbidden'; message: string }
  | { status: 'error'; message: string };

const MEMBERSHIP_STATUS_LABELS: Record<Profile['membershipStatus'], string> = {
  ACTIVE: 'Active member',
  ASSOCIATE: 'Associate',
};

function formatDateOfBirth(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function ProfileSectionCard({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon: typeof UserRound;
  action?: React.ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('min-w-0 p-5 sm:p-6', dashboardCardClassName, className)}>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[0.7rem] bg-accent/10 text-accent">
              <Icon size={20} aria-hidden />
            </div>
            <h2 className="pt-2 text-lg font-bold text-foreground">{title}</h2>
          </div>
          {action}
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </Card>
  );
}

function ProfileCardSkeleton() {
  return (
    <Card className={cn('h-full p-6', dashboardCardClassName)}>
      <div className="flex gap-3">
        <div className="size-10 animate-pulse bg-muted" />
        <div className="h-6 w-40 animate-pulse bg-muted" />
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse bg-muted" />
        ))}
      </div>
    </Card>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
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

export function MyProfile() {
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const isAllowed = canManageOwnProfile(actor);
  const isAssociate = actor.membershipStatus === 'ASSOCIATE';
  const [profileState, setProfileState] = useState<ProfileState>({
    status: 'loading',
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isResidencyDialogOpen, setIsResidencyDialogOpen] = useState(false);

  useEffect(() => {
    if (!isAllowed) return;
    let isActive = true;

    getProfile()
      .then((profile) => {
        if (isActive) setProfileState({ status: 'ready', profile });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        const apiError = toApiError(error);
        if (apiError.kind === 'unauthenticated') return;
        if (apiError.kind === 'forbidden') {
          setProfileState({ status: 'forbidden', message: apiError.message });
          return;
        }
        setProfileState({
          status: 'error',
          message: getUserFacingMessage(error),
        });
      });

    return () => {
      isActive = false;
    };
  }, [isAllowed, loadAttempt]);

  function handleRetry() {
    setProfileState({ status: 'loading' });
    setLoadAttempt((attempt) => attempt + 1);
  }

  function syncCurrentActor() {
    refreshActor().catch((error: unknown) => {
      if (toApiError(error).kind === 'unauthenticated') return;
      toast.info(
        'Reload the page to see your latest details across the dashboard.',
      );
    });
  }

  function handleSaved(profile: Profile, changes: ProfileChanges) {
    setProfileState({ status: 'ready', profile });
    setIsEditDialogOpen(false);
    toast.success('Your profile is updated');

    const isNameChanged =
      changes.firstName !== undefined || changes.lastName !== undefined;
    if (isNameChanged) syncCurrentActor();
  }

  function handleEmailChanged(profile: Profile) {
    setProfileState({ status: 'ready', profile });
    toast.success('Your email is changed', {
      description: `Use ${profile.email} the next time you sign in.`,
    });
    syncCurrentActor();
  }

  if (!isAllowed) return <NoAccess />;
  if (profileState.status === 'forbidden')
    return <NoAccess message={profileState.message} />;

  const profile =
    profileState.status === 'ready' ? profileState.profile : null;
  const displayName = profile
    ? `${profile.firstName} ${profile.lastName}`
    : `${actor.firstName} ${actor.lastName}`;
  const initials = profile
    ? getInitials(profile.firstName, profile.lastName)
    : getInitials(actor.firstName, actor.lastName);

  return (
    <DashboardPage>
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-[1.25rem] bg-linear-to-br from-[#091f36] via-[#103550] to-[#22526b] px-5 py-6 text-white shadow-sm sm:p-8">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar aria-hidden className="size-14 shrink-0 sm:size-16">
            <AvatarFallback className="bg-[#ffda98] text-xl font-semibold text-[#102d46]">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#ffda98] uppercase">My profile</p>
            <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl">{displayName}</h1>
            <p className="mt-1 text-sm text-white/85">{MEMBERSHIP_STATUS_LABELS[profile?.membershipStatus ?? actor.membershipStatus]}</p>
          </div>
        </div>
        <dl className="rounded-[0.875rem] border border-white/20 bg-white/5 px-4 py-3">
          <dt className="flex items-center gap-2 text-xs font-medium text-white/80"><IdCard className="size-4 text-[#ffda98]" aria-hidden /> Fellowship ID</dt>
          <dd className="mt-1 font-mono text-xl tracking-wider tabular-nums">{profile?.fellowshipId ?? actor.fellowshipId}</dd>
        </dl>
      </header>

      {profileState.status === 'loading' ? (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2" role="status">
          <ProfileCardSkeleton />
          <ProfileCardSkeleton />
          <span className="sr-only">Loading your profile…</span>
        </div>
      ) : null}

      {profileState.status === 'error' ? (
        <ErrorState message={profileState.message} onRetry={handleRetry} />
      ) : null}

      {profileState.status === 'ready' ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <ProfileSectionCard
            title="Profile details"
            icon={UserRound}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 normal-case tracking-normal text-accent"
                onClick={() => setIsEditDialogOpen(true)}
              >
                <PencilLine size={14} aria-hidden />
                Edit details
              </Button>
            }
          >
            <div className="grid gap-5">
              <section className="border-t border-border pt-4">
                <h3 className="mb-3 text-sm font-bold text-accent">Personal information</h3>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <DetailItem
                    label="First name"
                    value={profileState.profile.firstName}
                  />
                  <DetailItem
                    label="Last name"
                    value={profileState.profile.lastName}
                  />
                  <DetailItem
                    label="Phone number"
                    value={profileState.profile.phone}
                  />
                  <DetailItem
                    label="Date of birth"
                    value={formatDateOfBirth(profileState.profile.dateOfBirth)}
                  />
                </dl>
              </section>
              <section className="border-t border-border pt-4">
                <h3 className="mb-3 text-sm font-bold text-accent">Academic information</h3>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <DetailItem label="Class" value={profileState.profile.class} />
                  <DetailItem
                    label="Course"
                    value={profileState.profile.course}
                  />
                  <DetailItem
                    label={yearOfStudyJoinedLabel}
                    value={profileState.profile.yearOfStudy}
                  />
                </dl>
              </section>
            </div>
          </ProfileSectionCard>

          <ProfileEditDialog
            profile={profileState.profile}
            open={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
            onSaved={handleSaved}
          />

          {!isAssociate ? (
            <ProfileSectionCard
              title="Residency"
              icon={Home}
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 normal-case tracking-normal text-accent"
                  onClick={() => setIsResidencyDialogOpen(true)}
                >
                  <PencilLine size={14} aria-hidden />
                  Edit residency
                </Button>
              }
            >
              <DetailItem
                label="Where you stay"
                value={formatProfileResidency(profileState.profile)}
              />
            </ProfileSectionCard>
          ) : null}

          {!isAssociate ? (
            <ProfileSectionCard title="Talents" icon={Sparkles}>
              {profileState.profile.talents.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  You have no talents on file. The Chairman or General Secretary can add them.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {profileState.profile.talents.map((talent) => (
                    <li
                      key={talent.id}
                      className="rounded-full border border-border bg-secondary px-3 py-1 text-sm font-semibold"
                    >
                      {talent.name}
                    </li>
                  ))}
                </ul>
              )}
            </ProfileSectionCard>
          ) : null}

          {!isAssociate ? (
            <ProfileResidencyDialog
              profile={profileState.profile}
              open={isResidencyDialogOpen}
              onOpenChange={setIsResidencyDialogOpen}
              onSaved={(profile) => {
                setProfileState({ status: 'ready', profile });
                setIsResidencyDialogOpen(false);
                toast.success('Your residency is updated');
                syncCurrentActor();
              }}
            />
          ) : null}

          <EmailChangeCard
            email={profileState.profile.email}
            onChanged={handleEmailChanged}
          />
        </div>
      ) : null}
    </DashboardPage>
  );
}
