'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { addEventGuest } from '@/lib/api/events';
import { isValidPhone } from '@/lib/validation';

interface AddEventGuestDialogProps {
  open: boolean;
  eventId: string;
  onClose: () => void;
  onAdded: () => void | Promise<void>;
}

export function AddEventGuestDialog({
  open,
  eventId,
  onClose,
  onAdded,
}: AddEventGuestDialogProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFirstName('');
    setLastName('');
    setPhone('');
    setNote('');
    setFieldError(null);
  }, [open]);

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen && !isSaving) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedPhone = phone.trim();
    const trimmedNote = note.trim();

    if (!trimmedFirst || !trimmedLast) {
      setFieldError('Enter the guest’s first and last name.');
      return;
    }
    if (!trimmedPhone) {
      setFieldError('Enter the guest’s phone number.');
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      setFieldError('Enter a valid phone number, like +255 745 000 000.');
      return;
    }

    setIsSaving(true);
    setFieldError(null);
    try {
      await addEventGuest(eventId, {
        firstName: trimmedFirst,
        lastName: trimmedLast,
        phone: trimmedPhone,
        note: trimmedNote || undefined,
      });
      toast.success(`${trimmedFirst} ${trimmedLast} added as a guest`);
      await onAdded();
      onClose();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (apiError.kind === 'validation') {
        setFieldError(apiError.message);
        return;
      }
      toast.error("We couldn't add the guest", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>Add guest</AlertDialogTitle>
        <AlertDialogDescription>
          Visitors or alumni not in the system yet — they appear on the roster with no account.
        </AlertDialogDescription>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="add-guest-first-name">First name</Label>
              <Input
                id="add-guest-first-name"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setFieldError(null);
                }}
                disabled={isSaving}
                maxLength={80}
                autoFocus
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="add-guest-last-name">Last name</Label>
              <Input
                id="add-guest-last-name"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  setFieldError(null);
                }}
                disabled={isSaving}
                maxLength={80}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="add-guest-phone">Phone</Label>
            <Input
              id="add-guest-phone"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setFieldError(null);
              }}
              disabled={isSaving}
              maxLength={32}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="add-guest-note">Note (optional)</Label>
            <Input
              id="add-guest-note"
              value={note}
              placeholder="e.g. DIT alumni, friend of fellowship"
              onChange={(e) => setNote(e.target.value)}
              disabled={isSaving}
              maxLength={200}
            />
          </div>
          {fieldError ? (
            <p role="alert" className="text-sm text-destructive">
              {fieldError}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>Cancel</AlertDialogCancel>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Adding…' : 'Add guest'}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}