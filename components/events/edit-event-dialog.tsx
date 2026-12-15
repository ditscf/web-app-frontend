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
import { updateEvent } from '@/lib/api/events';

interface EditEventDialogProps {
  open: boolean;
  eventId: string;
  initialName: string;
  initialVenue: string | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export function EditEventDialog({
  open,
  eventId,
  initialName,
  initialVenue,
  onClose,
  onSaved,
}: EditEventDialogProps) {
  const [name, setName] = useState(initialName);
  const [venue, setVenue] = useState(initialVenue ?? '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setVenue(initialVenue ?? '');
  }, [open, initialName, initialVenue]);

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen && !isSaving) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Enter the event name.');
      return;
    }

    setIsSaving(true);
    try {
      await updateEvent(eventId, {
        name: trimmedName,
        venue: venue.trim() === '' ? null : venue.trim(),
      });
      toast.success('Event updated');
      await onSaved();
      onClose();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't save the event", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>Edit event</AlertDialogTitle>
        <AlertDialogDescription>
          Update the event name or venue shown on the fellowship events page.
        </AlertDialogDescription>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="edit-event-name">Name</Label>
            <Input
              id="edit-event-name"
              value={name}
              onChange={(change) => setName(change.target.value)}
              disabled={isSaving}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="edit-event-venue">Venue (optional)</Label>
            <Input
              id="edit-event-venue"
              value={venue}
              onChange={(change) => setVenue(change.target.value)}
              disabled={isSaving}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>Cancel</AlertDialogCancel>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save'}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}