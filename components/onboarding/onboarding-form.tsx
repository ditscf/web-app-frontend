'use client';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCheck,
  Home,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useCurrentActor, useRefreshCurrentActor } from '@/components/auth/current-actor-provider';
import {
  ResidencyFields,
  buildResidencyPayload,
  validateResidencyForm,
  type ResidencyFormValue,
} from '@/components/residency/residency-fields';
import { Button } from '@/components/ui/button';
import { DASHBOARD_HOME_PATH } from '@/constants/constant';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { listMinistries, type Ministry } from '@/lib/api/ministries';
import { completeOnboarding } from '@/lib/api/onboarding';
import { listTalents, type Talent } from '@/lib/api/talents';
import { isOnboardingRequired } from '@/lib/auth/access';
import { campusBlockLabels, type CampusBlock } from '@/lib/onboarding-options';
import { cn } from '@/lib/utils';

type CatalogState<T> =
  | { status: 'loading' }
  | { status: 'ready'; items: T[] }
  | { status: 'error'; message: string };

const SELECTION_ERROR_ID = 'onboarding-selection-error';
const STEPS = [
  { label: 'Where you stay', icon: Home },
  { label: 'Ministries', icon: UsersRound },
  { label: 'Talents', icon: Sparkles },
  { label: 'Review', icon: ClipboardCheck },
] as const;

const EMPTY_RESIDENCY: ResidencyFormValue = {
  type: '',
  campusBlock: '',
  offCampusLocation: '',
};

export function OnboardingForm() {
  const router = useRouter();
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const isRequired = isOnboardingRequired(actor);
  const [step, setStep] = useState(0);
  const [ministriesState, setMinistriesState] = useState<CatalogState<Ministry>>({
    status: 'loading',
  });
  const [talentsState, setTalentsState] = useState<CatalogState<Talent>>({
    status: 'loading',
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [residency, setResidency] = useState<ResidencyFormValue>(EMPTY_RESIDENCY);
  const [residencyErrors, setResidencyErrors] = useState<ReturnType<typeof validateResidencyForm>>(
    {},
  );
  const [selectedMinistryIds, setSelectedMinistryIds] = useState<string[]>([]);
  const [selectedTalentIds, setSelectedTalentIds] = useState<string[]>([]);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const talentsByCategory = useMemo(() => {
    if (talentsState.status !== 'ready') return [];
    const map = new Map<string, Talent[]>();
    for (const talent of talentsState.items) {
      const key = talent.category ?? 'Other';
      const list = map.get(key) ?? [];
      list.push(talent);
      map.set(key, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [talentsState]);

  useEffect(() => {
    document.getElementById('onboarding-title')?.focus();
  }, [step]);

  useEffect(() => {
    if (!isRequired) router.replace(DASHBOARD_HOME_PATH);
  }, [isRequired, router]);

  useEffect(() => {
    if (!isRequired) return;
    let isActive = true;

    Promise.all([listMinistries(), listTalents()])
      .then(([ministries, talents]) => {
        if (!isActive) return;
        setMinistriesState({ status: 'ready', items: ministries });
        setTalentsState({ status: 'ready', items: talents });
      })
      .catch((error: unknown) => {
        if (!isActive || toApiError(error).kind === 'unauthenticated') return;
        const message = getUserFacingMessage(error);
        setMinistriesState({ status: 'error', message });
        setTalentsState({ status: 'error', message });
      });

    return () => {
      isActive = false;
    };
  }, [isRequired, loadAttempt]);

  function handleRetry() {
    setMinistriesState({ status: 'loading' });
    setTalentsState({ status: 'loading' });
    setLoadAttempt((attempt) => attempt + 1);
  }

  function toggleId(ids: string[], id: string, setter: (next: string[]) => void) {
    setter(ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
    if (selectionError) setSelectionError(null);
  }

  function goToStep(next: number) {
    setSelectionError(null);
    setResidencyErrors({});
    setStep(next);
  }

  function advanceFromStep(event: FormEvent) {
    event.preventDefault();
    if (step === 0) {
      const errors = validateResidencyForm(residency);
      if (Object.keys(errors).length > 0) {
        setResidencyErrors(errors);
        return;
      }
      goToStep(1);
      return;
    }
    if (step === 1) {
      goToStep(2);
      return;
    }
    if (step === 2) {
      if (selectedMinistryIds.length + selectedTalentIds.length === 0) {
        setSelectionError('Choose at least one ministry or one talent.');
        return;
      }
      goToStep(3);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step !== 3 || isSubmitting) return;

    const payload = buildResidencyPayload(residency);
    if (!payload) {
      setSelectionError('Add where you stay before confirming.');
      goToStep(0);
      return;
    }
    if (selectedMinistryIds.length + selectedTalentIds.length === 0) {
      setSelectionError('Choose at least one ministry or one talent.');
      return;
    }

    setIsSubmitting(true);
    setSelectionError(null);
    try {
      await completeOnboarding({
        residency: payload,
        ministryIds: selectedMinistryIds,
        talentIds: selectedTalentIds,
      });
    } catch (error) {
      setIsSubmitting(false);
      const apiError = toApiError(error);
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

    await refreshActor();
    toast.success("You're all set", {
      description: 'Your setup is saved. Welcome to DITSCF.',
    });
    router.replace(DASHBOARD_HOME_PATH);
  }

  if (!isRequired) return null;

  const catalogsReady =
    ministriesState.status === 'ready' && talentsState.status === 'ready';
  const catalogsError =
    ministriesState.status === 'error' ? ministriesState : talentsState.status === 'error' ? talentsState : null;

  const stepTitle = [
    `Welcome to DITSCF, ${actor.firstName}`,
    'Ministries (optional)',
    'Talents (optional)',
    'Review and confirm',
  ][step];

  const stepDescription = [
    'Tell us whether you stay on campus or off campus. This helps welfare and fellowship care.',
    'Choose worship and service teams you would like to join, if any.',
    'Share skills and interests for fellowship life—even if you are not in a ministry.',
    'Confirm residency, ministries, and talents before opening your dashboard.',
  ][step];

  return (
    <div className="mx-auto grid max-w-6xl overflow-hidden rounded-xl border border-border bg-card shadow-overlay lg:grid-cols-[minmax(16rem,0.75fr)_minmax(0,1.65fr)]">
      <aside className="border-b border-border bg-linear-to-br from-accent/10 via-secondary to-card p-6 sm:p-8 lg:border-r lg:border-b-0">
        <h2 className="mb-6 text-lg font-bold tracking-tight lg:mb-10">Member setup</h2>
        <nav aria-label="Onboarding progress">
          <ol className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-6">
            {STEPS.map(({ label, icon: Icon }, index) => {
              const complete = index < step;
              const active = index === step;
              return (
                <li
                  key={label}
                  aria-current={active ? 'step' : undefined}
                  className="relative flex min-w-0 items-start gap-3"
                >
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-full border',
                      complete && 'border-success bg-success text-success-foreground',
                      active &&
                        'border-primary bg-primary text-primary-foreground ring-2 ring-primary/35 ring-offset-2 ring-offset-secondary',
                      !active && !complete && 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    {complete ? <Check size={18} aria-hidden /> : <Icon size={17} aria-hidden />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {complete ? 'Completed' : active ? 'In progress' : 'Up next'}
                    </p>
                    <p
                      className={cn(
                        'mt-0.5 text-sm font-bold',
                        !complete && !active && 'text-muted-foreground',
                      )}
                    >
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
          <div
            className="h-full bg-primary transition-[width] motion-reduce:transition-none"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <div className="p-6 sm:p-8 lg:p-10">
          <header className="mb-7">
            <p className="text-xs font-bold tracking-widest text-accent uppercase">
              Step {step + 1} of {STEPS.length}
            </p>
            <h1
              id="onboarding-title"
              tabIndex={-1}
              className="mt-2 text-2xl font-bold tracking-tight outline-none sm:text-3xl"
            >
              {stepTitle}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stepDescription}</p>
          </header>

          {(ministriesState.status === 'loading' || talentsState.status === 'loading') && (
            <p role="status" className="text-sm text-muted-foreground">
              Loading options…
            </p>
          )}

          {catalogsError && (
            <div role="alert" className="rounded-lg border border-border bg-muted p-4">
              <p className="font-bold">We couldn&apos;t load setup options.</p>
              <p className="mt-1 text-sm text-muted-foreground">{catalogsError.message}</p>
              <Button type="button" className="mt-4" onClick={handleRetry}>
                Try again
              </Button>
            </div>
          )}

          {catalogsReady && (
            <form
              noValidate
              onSubmit={step === 3 ? handleSubmit : advanceFromStep}
              className="grid gap-5"
            >
              {step === 0 && (
                <ResidencyFields
                  value={residency}
                  onChange={setResidency}
                  blockError={residencyErrors.blockError ?? residencyErrors.typeError ?? null}
                  locationError={residencyErrors.locationError ?? null}
                />
              )}

              {step === 1 && (
                <SelectionGrid
                  legend="Ministries"
                  items={ministriesState.items.map((m) => ({ id: m.id, label: m.name }))}
                  selectedIds={selectedMinistryIds}
                  onToggle={(id) => toggleId(selectedMinistryIds, id, setSelectedMinistryIds)}
                />
              )}

              {step === 2 && (
                <div className="grid gap-6">
                  {talentsByCategory.map(([category, items]) => (
                    <SelectionGrid
                      key={category}
                      legend={category}
                      items={items.map((t) => ({ id: t.id, label: t.name }))}
                      selectedIds={selectedTalentIds}
                      onToggle={(id) => toggleId(selectedTalentIds, id, setSelectedTalentIds)}
                    />
                  ))}
                  {talentsState.items.length === 0 && (
                    <p className="text-sm text-muted-foreground">No talents are available yet.</p>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="grid gap-4 text-sm">
                  <ReviewBlock title="Residency">
                    {residency.type === 'IN_CAMPUS' && residency.campusBlock
                      ? `On campus — ${campusBlockLabels[residency.campusBlock as CampusBlock]}`
                      : residency.offCampusLocation.trim()
                        ? `Off campus — ${residency.offCampusLocation.trim()}`
                        : '—'}
                  </ReviewBlock>
                  <ReviewBlock title="Ministries">
                    {selectedMinistryIds.length === 0
                      ? 'None'
                      : ministriesState.items
                          .filter((m) => selectedMinistryIds.includes(m.id))
                          .map((m) => m.name)
                          .join(', ')}
                  </ReviewBlock>
                  <ReviewBlock title="Talents">
                    {selectedTalentIds.length === 0
                      ? 'None'
                      : talentsState.items
                          .filter((t) => selectedTalentIds.includes(t.id))
                          .map((t) => t.name)
                          .join(', ')}
                  </ReviewBlock>
                  <p className="text-muted-foreground">
                    After you confirm, a Ministry Leader or the Chairman can update your
                    ministries. The Chairman or General Secretary can update talents. You can change
                    where you stay from your profile.
                  </p>
                </div>
              )}

              {selectionError && (
                <p
                  id={SELECTION_ERROR_ID}
                  role="alert"
                  className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm font-semibold text-destructive"
                >
                  {selectionError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                {step > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => goToStep(step - 1)}
                    disabled={isSubmitting}
                  >
                    <ArrowLeft aria-hidden /> Back
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit" size="lg" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Saving…'
                    : step === 3
                      ? 'Confirm and continue'
                      : 'Continue'}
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

function SelectionGrid({
  legend,
  items,
  selectedIds,
  onToggle,
}: {
  legend: string;
  items: { id: string; label: string }[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <fieldset aria-describedby={undefined}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:bg-muted has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="checkbox"
              checked={selectedIds.includes(item.id)}
              onChange={() => onToggle(item.id)}
              className="size-4 shrink-0 accent-primary"
            />
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ReviewBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-secondary p-4">
      <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</p>
      <p className="mt-1 font-semibold">{children}</p>
    </div>
  );
}