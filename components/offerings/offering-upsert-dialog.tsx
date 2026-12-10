'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { upsertOffering } from '@/lib/api/offerings';

export interface OfferingUpsertInitialValues {
  offeredOn: string;
  amountTzs: number;
}

interface OfferingUpsertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'add' | 'edit';
  initialValues?: OfferingUpsertInitialValues;
  onSaved: () => void | Promise<void>;
}

export function OfferingUpsertDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  onSaved,
}: OfferingUpsertDialogProps) {
  const [offeredOn, setOfferedOn] = useState('');
  const [amountDraft, setAmountDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialValues) {
      setOfferedOn(initialValues.offeredOn);
      setAmountDraft(String(initialValues.amountTzs));
      return;
    }
    setOfferedOn('');
    setAmountDraft('');
  }, [open, mode, initialValues]);

  function handleClose() {
    if (isSaving) return;
    onOpenChange(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSaving) return;
    onOpenChange(nextOpen);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(offeredOn)) {
      toast.error('Enter the offering date as YYYY-MM-DD.');
      return;
    }
    const amountTzs = Number(amountDraft);
    if (!Number.isInteger(amountTzs) || amountTzs < 1) {
      toast.error('Enter a whole TZS amount of at least 1.');
      return;
    }

    setIsSaving(true);
    try {
      await upsertOffering({ offeredOn, amountTzs });
      toast.success(
        mode === 'add'
          ? `Offering saved for ${offeredOn}`
          : `Offering updated for ${offeredOn}`,
      );
      onOpenChange(false);
      await onSaved();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't save that offering", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle>
            {mode === 'add' ? 'Add offering' : 'Edit offering'}
          </AlertDialogTitle>
        </AlertDialogHeader>
        {open ? (
          <form className="grid gap-4" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="offering-date">Date</Label>
              <Input
                id="offering-date"
                type="date"
                value={offeredOn}
                onChange={(change) => setOfferedOn(change.target.value)}
                disabled={isSaving}
                autoFocus
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="offering-amount">Amount (TZS)</Label>
              <Input
                id="offering-amount"
                inputMode="numeric"
                value={amountDraft}
                onChange={(change) => setAmountDraft(change.target.value)}
                disabled={isSaving}
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSaving}
              >
                Close
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}