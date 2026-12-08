'use client';

import { ArrowLeft, ArrowRight, Check, ClipboardCheck, UsersRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { Button } from '@/components/ui/button';
import { DASHBOARD_HOME_PATH } from '@/constants/constant';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { listMinistries, type Ministry } from '@/lib/api/ministries';
import { completeOnboarding } from '@/lib/api/onboarding';
import { isOnboardingRequired } from '@/lib/auth/access';
import { cn } from '@/lib/utils';

type MinistriesState =
  | { status: 'loading' }
  | { status: 'ready'; ministries: Ministry[] }
  | { status: 'error'; message: string };

const SELECTION_ERROR_ID = 'ministries-error';
const STEPS = [
  { label: 'Choose ministries', icon: UsersRound },
  { label: 'Review and confirm', icon: ClipboardCheck },
] as const;

const NO_SELECTION_MESSAGE = 'Choose at least one ministry.';

export function OnboardingForm() {
  const router = useRouter();
  const actor = useCurrentActor();
  const isRequired = isOnboardingRequired(actor);
  const [ministriesState, setMinistriesState] = useState<MinistriesState>({
    status: 'loading',
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReview, setIsReview] = useState(false);
  const currentStep = isReview ? 1 : 0;

  function changeStep(review: boolean) {
    setSelectionError(null);
    setIsReview(review);
  }

  useEffect(() => {
    document.getElementById('onboarding-title')?.focus();
  }, [isReview]);

  useEffect(() => {
    if (!isRequired) router.replace(DASHBOARD_HOME_PATH);
  }, [isRequired, router]);

  useEffect(() => {
    if (!isRequired) return;
    let isActive = true;

    listMinistries()
      .then((ministries) => {
        if (isActive) setMinistriesState({ status: 'ready', ministries });
      })
      .catch((error: unknown) => {
        if (!isActive || toApiError(error).kind === 'unauthenticated') return;
        setMinistriesState({
          status: 'error',
          message: getUserFacingMessage(error),
        });
      });

    return () => {
      isActive = false;
    };
  }, [isRequired, loadAttempt]);

  function handleRetry() {
    setMinistriesState({ status: 'loading' });
    setLoadAttempt((attempt) => attempt + 1);
  }

  function handleToggleMinistry(ministryId: string) {
    setSelectedIds((current) =>
      current.includes(ministryId)
        ? current.filter((id) => id !== ministryId)
        : [...current, ministryId],
    );
    if (selectionError) setSelectionError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (selectedIds.length === 0) {
      setSelectionError(NO_SELECTION_MESSAGE);
      return;
    }

    if (!isReview) {
      changeStep(true);
      return;
    }

    setSelectionError(null);
    setIsSubmitting(true);
    try {
      await completeOnboarding(selectedIds);
    } catch (error) {
      const apiError = toApiError(error);
      setIsSubmitting(false);
      if (apiError.kind === 'unauthenticated') return;
      if (apiError.kind === 'conflict') {
        router.replace(DASHBOARD_HOME_PATH);
        return;
      }
      if (apiError.kind === 'validation') {
        setSelectionError(apiError.messages.join(' '));
        return;
      }
      setSelectionError(getUserFacingMessage(error));
      return;
    }

    toast.success("You're all set", {
      description: 'Your ministries are saved. Welcome to DITSCF.',
    });
    router.replace(DASHBOARD_HOME_PATH);
  }

  if (!isRequired) return null;

  return (
    <div className="mx-auto grid max-w-6xl overflow-hidden rounded-xl border border-border bg-card shadow-overlay lg:grid-cols-[minmax(16rem,0.75fr)_minmax(0,1.65fr)]">
      <aside className="border-b border-border bg-linear-to-br from-accent/10 via-secondary to-card p-6 sm:p-8 lg:border-r lg:border-b-0">
        <h2 className="mb-6 text-lg font-bold tracking-tight lg:mb-10">Member setup</h2>
        <nav aria-label="Onboarding progress">
          <ol className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-8">
            {STEPS.map(({ label, icon: Icon }, index) => {
              const complete = index < currentStep;
              const active = index === currentStep;

              return (
                <li
                  key={label}
                  aria-current={active ? 'step' : undefined}
                  className={cn(
                    'relative flex min-w-0 items-start gap-3',
                    index === 0 && 'after:absolute after:top-5 after:right-0 after:left-12 after:hidden after:h-px after:bg-border lg:after:top-12 lg:after:bottom-[-1.5rem] lg:after:left-5 lg:after:block lg:after:h-auto lg:after:w-px',
                    complete && 'after:bg-success',
                  )}
                >
                  <span className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-full border',
                    complete && 'border-success bg-success text-success-foreground',
                    active && 'border-primary bg-primary text-primary-foreground ring-2 ring-primary/35 ring-offset-2 ring-offset-secondary',
                    !active && !complete && 'border-border bg-card text-muted-foreground',
                  )}>
                    {complete ? <Check size={18} aria-hidden /> : <Icon size={17} aria-hidden />}
                  </span>
                  <div className="relative z-10 min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {complete ? 'Completed' : active ? 'In progress' : 'Up next'}
                    </p>
                    <p className={cn('mt-0.5 text-sm font-bold', !complete && !active && 'text-muted-foreground')}>
                      {label}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </nav>
      </aside>

      <div className="min-w-0">
        <div className="h-1 bg-secondary" aria-hidden="true">
          <div className={cn('h-full bg-primary transition-[width] motion-reduce:transition-none', isReview ? 'w-full' : 'w-1/2')} />
        </div>
        <div className="p-6 sm:p-8 lg:p-10">
          <header className="mb-7">
            <p className="text-xs font-bold tracking-widest text-accent uppercase">
              Step {currentStep + 1} of {STEPS.length}
            </p>
            <h1 id="onboarding-title" tabIndex={-1} className="mt-2 text-2xl font-bold tracking-tight outline-none sm:text-3xl">
              {isReview ? 'Review your ministries' : `Welcome to DITSCF, ${actor.firstName}`}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {isReview
                ? 'Confirm the ministries you want to join before opening your dashboard.'
                : 'Choose one or more ministries you would like to serve in.'}
            </p>
          </header>

          {ministriesState.status === 'loading' && (
            <p role="status" className="text-sm text-muted-foreground">Loading ministries…</p>
          )}

          {ministriesState.status === 'error' && (
            <div role="alert" className="rounded-lg border border-border bg-muted p-4">
              <p className="font-bold">We couldn&apos;t load the ministries.</p>
              <p className="mt-1 text-sm text-muted-foreground">{ministriesState.message}</p>
              <Button type="button" className="mt-4" onClick={handleRetry}>Try again</Button>
            </div>
          )}

          {ministriesState.status === 'ready' && (
            <form noValidate onSubmit={handleSubmit} className="grid gap-5">
              {isReview ? (
                <ul aria-label="Selected ministries" className="grid gap-2 sm:grid-cols-2">
                  {ministriesState.ministries.filter(({ id }) => selectedIds.includes(id)).map(({ id, name }) => (
                    <li key={id} className="flex items-center gap-3 rounded-lg border border-border bg-secondary p-4 text-sm font-semibold">
                      <Check size={16} className="shrink-0 text-success" aria-hidden />
                      {name}
                    </li>
                  ))}
                </ul>
              ) : (
                <fieldset aria-describedby={selectionError ? SELECTION_ERROR_ID : undefined}>
                  <legend className="sr-only">Ministries</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ministriesState.ministries.map((ministry) => (
                      <label
                        key={ministry.id}
                        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:bg-muted has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
                      >
                        <input
                          type="checkbox"
                          name="ministryIds"
                          value={ministry.id}
                          checked={selectedIds.includes(ministry.id)}
                          onChange={() => handleToggleMinistry(ministry.id)}
                          className="size-4 shrink-0 accent-primary"
                        />
                        {ministry.name}
                      </label>
                    ))}
                  </div>
                  {ministriesState.ministries.length === 0 && (
                    <p className="text-sm text-muted-foreground">No ministries are available yet.</p>
                  )}
                </fieldset>
              )}

              {selectionError && (
                <p id={SELECTION_ERROR_ID} role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm font-semibold text-destructive">
                  {selectionError}
                </p>
              )}

              {isReview && (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  After you confirm, a Ministry Leader or the Chairman can update your ministries.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                {isReview ? (
                  <Button type="button" variant="outline" size="lg" onClick={() => changeStep(false)} disabled={isSubmitting}>
                    <ArrowLeft aria-hidden /> Back
                  </Button>
                ) : (
                  <p aria-live="polite" className="text-sm font-medium text-muted-foreground">
                    {selectedIds.length} selected
                  </p>
                )}
                <Button type="submit" size="lg" disabled={isSubmitting || ministriesState.ministries.length === 0}>
                  {isSubmitting ? 'Saving…' : isReview ? 'Confirm and continue' : 'Continue to review'}
                  {!isSubmitting && <ArrowRight aria-hidden />}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
