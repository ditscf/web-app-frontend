'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRefreshCurrentActor } from '@/components/auth/current-actor-provider';
import {
  ResidencyFields,
  buildResidencyPayload,
  validateResidencyForm,
  type ResidencyFormValue,
} from '@/components/residency/residency-fields';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { updateProfile, type Profile } from '@/lib/api/profile';

function toFormValue(profile: Profile): ResidencyFormValue {
  return {
    type: profile.residencyType ?? '',
    campusBlock: profile.campusBlock ?? '',
    offCampusLocation: profile.offCampusLocation ?? '',
  };
}

type ProfileResidencyDialogProps = {
  profile: Profile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (profile: Profile) => void;
};

export function ProfileResidencyDialog({
  profile,
  open,
  onOpenChange,
  onSaved,
}: ProfileResidencyDialogProps) {
  const refreshActor = useRefreshCurrentActor();
  const [residency, setResidency] = useState<ResidencyFormValue>(() => toFormValue(profile));
  const [errors, setErrors] = useState<ReturnType<typeof validateResidencyForm>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setResidency(toFormValue(profile));
      setErrors({});
      setFormError(null);
    }
  }, [open, profile]);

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
      const updated = await updateProfile({ residency: payload });
      await refreshActor();
      onSaved(updated);
    } catch (error) {
      setIsSubmitting(false);
      if (toApiError(error).kind === 'unauthenticated') return;
      setFormError(getUserFacingMessage(error));
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-h-[min(90vh,40rem)] overflow-y-auto sm:max-w-lg">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle>Where you stay</AlertDialogTitle>
          <p className="text-sm text-muted-foreground">
            Update your hostel block or off-campus location for welfare coordination.
          </p>
        </AlertDialogHeader>
        {open ? (
          <form onSubmit={handleSubmit} className="grid gap-4">
            <ResidencyFields
              value={residency}
              onChange={setResidency}
              idPrefix="profile-residency"
              blockError={errors.blockError ?? errors.typeError ?? null}
              locationError={errors.locationError ?? null}
            />
            {formError && (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {formError}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}