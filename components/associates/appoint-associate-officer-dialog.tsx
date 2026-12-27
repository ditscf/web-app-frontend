'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FellowshipIdField } from '@/components/ministries/fellowship-id-field';
import { Button } from '@/components/ui/button';
import type { AssociateOffice } from '@/lib/auth/access';
import { associateOfficeLabel } from '@/lib/auth/associate-office-labels';
import {
  appointAssociateOfficer,
  getAssociateLookupBlocker,
  lookupAssociateMember,
} from '@/lib/api/associates';
import { getUserFacingMessage, toApiError, type ApiErrorKind } from '@/lib/api/errors';
import { FELLOWSHIP_ID_LENGTH, fellowshipIdSchema } from '@/lib/validation';

type DialogStage =
  | { stage: 'enter' }
  | { stage: 'confirm'; member: { fellowshipId: string; firstName: string; lastName: string } };

const FIELD_ERROR_KINDS: readonly ApiErrorKind[] = ['validation', 'not_found', 'conflict'];
const FELLOWSHIP_ID_INPUT_ID = 'associate-officer-fellowship-id';

export interface AppointAssociateOfficerTarget {
  office: AssociateOffice;
  currentHolder: { firstName: string; lastName: string } | null;
}

interface AppointAssociateOfficerDialogProps {
  target: AppointAssociateOfficerTarget | null;
  yearLabel: string;
  onClose: () => void;
  onAppointed: () => void;
  onRefused: () => void;
}

export function AppointAssociateOfficerDialog({
  target,
  yearLabel,
  onClose,
  onAppointed,
  onRefused,
}: AppointAssociateOfficerDialogProps) {
  const [dialogStage, setDialogStage] = useState<DialogStage>({ stage: 'enter' });
  const [fellowshipId, setFellowshipId] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isAppointing, setIsAppointing] = useState(false);
  const isBusy = isLookingUp || isAppointing;
  const officeLabel = target ? associateOfficeLabel(target.office) : '';

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen && !isBusy) onClose();
  }

  async function handleEnterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    const parsed = fellowshipIdSchema.safeParse(fellowshipId);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? `A Fellowship ID has ${FELLOWSHIP_ID_LENGTH} digits.`);
      return;
    }

    setIsLookingUp(true);
    try {
      const member = await lookupAssociateMember(parsed.data);
      const blocker = getAssociateLookupBlocker(member);
      if (blocker) {
        setFieldError(blocker);
        return;
      }
      setDialogStage({
        stage: 'confirm',
        member: {
          fellowshipId: member.fellowshipId,
          firstName: member.firstName,
          lastName: member.lastName,
        },
      });
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (FIELD_ERROR_KINDS.includes(apiError.kind)) {
        setFieldError(apiError.message);
        return;
      }
      toast.error("We couldn't confirm that Fellowship ID", { description: getUserFacingMessage(error) });
      if (apiError.kind === 'forbidden') onRefused();
    } finally {
      setIsLookingUp(false);
    }
  }

  async function handleConfirm() {
    if (!target || dialogStage.stage !== 'confirm' || isAppointing) return;

    setIsAppointing(true);
    try {
      await appointAssociateOfficer(dialogStage.member.fellowshipId, target.office);
      toast.success(`${dialogStage.member.firstName} ${dialogStage.member.lastName} is now ${officeLabel}.`);
      onAppointed();
      onClose();
    } catch (error) {
      const apiError = toApiError(error);
      setIsAppointing(false);
      if (apiError.kind === 'unauthenticated') return;
      if (FIELD_ERROR_KINDS.includes(apiError.kind)) {
        setFieldError(apiError.message);
        setDialogStage({ stage: 'enter' });
        return;
      }
      toast.error('Appointment did not go through', { description: getUserFacingMessage(error) });
      if (apiError.kind === 'forbidden') onRefused();
    }
  }

  return (
    <AlertDialog open={target !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        {target ? (
          <>
            <AlertDialogTitle>
              {target.currentHolder
                ? `Replace ${officeLabel}`
                : `Appoint ${officeLabel}`}
            </AlertDialogTitle>

            {dialogStage.stage === 'enter' ? (
              <form noValidate onSubmit={handleEnterSubmit} className="grid gap-4">
                <AlertDialogDescription>
                  {target.currentHolder
                    ? `${target.currentHolder.firstName} ${target.currentHolder.lastName} holds this role now. The associate you appoint replaces them for ${yearLabel}.`
                    : `Enter the Fellowship ID of an onboarded associate to appoint for ${yearLabel}.`}
                  {target.office === 'BOARD_MEMBER'
                    ? ' Up to four associate board members may serve at once.'
                    : null}
                </AlertDialogDescription>
                <FellowshipIdField
                  id={FELLOWSHIP_ID_INPUT_ID}
                  label="Associate's Fellowship ID"
                  autoFocus
                  value={fellowshipId}
                  error={fieldError}
                  disabled={isBusy}
                  onValueChange={(value) => {
                    setFellowshipId(value);
                    if (fieldError) setFieldError(null);
                  }}
                />
                <AlertDialogFooter>
                  <AlertDialogCancel type="button" disabled={isBusy}>
                    Cancel
                  </AlertDialogCancel>
                  <Button type="submit" disabled={isBusy}>
                    {isLookingUp ? 'Checking…' : 'Continue'}
                  </Button>
                </AlertDialogFooter>
              </form>
            ) : (
              <>
                <AlertDialogDescription>
                  Confirm {dialogStage.member.firstName} {dialogStage.member.lastName} (
                  {dialogStage.member.fellowshipId}) as {officeLabel} for {yearLabel}.
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel type="button" disabled={isBusy}>
                    Back
                  </AlertDialogCancel>
                  <Button type="button" onClick={handleConfirm} disabled={isBusy}>
                    {isAppointing ? 'Appointing…' : 'Confirm'}
                  </Button>
                </AlertDialogFooter>
              </>
            )}
          </>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}