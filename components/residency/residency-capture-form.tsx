'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useRefreshCurrentActor } from '@/components/auth/current-actor-provider';
import { Button } from '@/components/ui/button';
import { DASHBOARD_HOME_PATH } from '@/constants/constant';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { updateProfile } from '@/lib/api/profile';
import {
  ResidencyFields,
  buildResidencyPayload,
  validateResidencyForm,
  type ResidencyFormValue,
} from '@/components/residency/residency-fields';

const EMPTY: ResidencyFormValue = { type: '', campusBlock: '', offCampusLocation: '' };

export function ResidencyCaptureForm() {
  const router = useRouter();
  const refreshActor = useRefreshCurrentActor();
  const [residency, setResidency] = useState<ResidencyFormValue>(EMPTY);
  const [errors, setErrors] = useState<ReturnType<typeof validateResidencyForm>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateResidencyForm(residency);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    const payload = buildResidencyPayload(residency);
    if (!payload) return;

    setIsSubmitting(true);
    setFormError(null);
    try {
      await updateProfile({ residency: payload });
      await refreshActor();
      toast.success('Saved', { description: 'Your residency is on file.' });
      router.replace(DASHBOARD_HOME_PATH);
    } catch (error) {
      setIsSubmitting(false);
      if (toApiError(error).kind === 'unauthenticated') return;
      setFormError(getUserFacingMessage(error));
    }
  }

  return (
    <Card>
      <h1 className="text-2xl font-bold tracking-tight">Where do you stay?</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We need this for welfare and fellowship care. You can update it anytime from your profile.
      </p>
      <form onSubmit={handleSubmit} className="mt-6 grid gap-5" noValidate>
        <ResidencyFields
          value={residency}
          onChange={setResidency}
          blockError={errors.blockError ?? errors.typeError ?? null}
          locationError={errors.locationError ?? null}
        />
        {formError && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Continue to dashboard'}
        </Button>
      </form>
    </Card>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-6 shadow-overlay sm:p-8">
      {children}
    </div>
  );
}