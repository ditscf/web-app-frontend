'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Megaphone } from 'lucide-react';
import { toast } from 'sonner';
import { dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  createEventUpdate,
  listEventUpdates,
  removeEventUpdate,
  type EventStatus,
  type EventUpdate,
} from '@/lib/api/events';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface EventUpdatesProps {
  eventId: string;
  eventStatus: EventStatus;
  canMutate: boolean;
}

export function EventUpdates({ eventId, eventStatus, canMutate }: EventUpdatesProps) {
  const [updates, setUpdates] = useState<EventUpdate[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<EventUpdate | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await listEventUpdates(eventId);
      setUpdates(data.updates);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      setLoadError(getUserFacingMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handlePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedTitle) {
      toast.error('Enter a title for this update.');
      return;
    }
    if (!trimmedBody) {
      toast.error('Enter the message members should see.');
      return;
    }

    setIsPosting(true);
    try {
      await createEventUpdate(eventId, {
        title: trimmedTitle,
        body: trimmedBody,
      });
      toast.success('Update posted');
      setTitle('');
      setBody('');
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't post that update", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsPosting(false);
    }
  }

  async function handleRemoveConfirm() {
    if (!removeTarget) return;
    try {
      await removeEventUpdate(eventId, removeTarget.id);
      toast.success('Update removed');
      setRemoveTarget(null);
      await reload();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't remove that update", {
        description: getUserFacingMessage(error),
      });
    }
  }

  return (
    <>
      <Card className={dashboardCardClassName}>
        <CardHeader>
          <CardTitle className="font-semibold tracking-normal normal-case">
            Updates for participants
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Committee messages for members joining this event — travel, venue changes, what to
            bring, and similar.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {canMutate ? (
            <form className="grid max-w-xl gap-3" onSubmit={handlePost}>
              <div className="grid gap-2">
                <Label htmlFor="event-update-title">Title</Label>
                <Input
                  id="event-update-title"
                  value={title}
                  onChange={(change) => setTitle(change.target.value)}
                  disabled={isPosting}
                  placeholder="Transport plan"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="event-update-body">Message</Label>
                <Textarea
                  id="event-update-body"
                  value={body}
                  onChange={(change) => setBody(change.target.value)}
                  disabled={isPosting}
                  rows={4}
                  placeholder="Meet at the main gate at 7:30. Bring your fellowship ID."
                />
              </div>
              <Button type="submit" disabled={isPosting} className="w-fit">
                {isPosting ? 'Posting…' : 'Post update'}
              </Button>
            </form>
          ) : null}

          {isLoading ? (
            <p className="text-sm text-muted-foreground" role="status">
              Loading updates…
            </p>
          ) : null}

          {loadError ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
                Try again
              </Button>
            </div>
          ) : null}

          {!isLoading && !loadError && updates.length === 0 ? (
            <div className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-center">
              <span className="mb-1 grid size-11 place-items-center rounded-xl bg-muted text-foreground">
                <Megaphone className="size-5" aria-hidden />
              </span>
              <p className="font-semibold">No updates yet</p>
              <p className="text-sm text-muted-foreground">
                {canMutate
                  ? 'Post the first message for people going to this event.'
                  : 'When the committee posts updates, they will appear here.'}
              </p>
            </div>
          ) : null}

          {updates.length > 0 ? (
            <ul className="divide-y divide-border">
              {updates.map((update) => (
                <li key={update.id} className="space-y-2 py-4 first:pt-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-foreground">{update.title}</h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">
                        {update.body}
                      </p>
                      <p className="mt-3 text-xs text-muted-foreground">
                        {update.author.firstName} {update.author.lastName} ·{' '}
                        {update.author.fellowshipId} ·{' '}
                        {dateFormat.format(new Date(update.createdAt))}
                      </p>
                    </div>
                    {canMutate ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() => setRemoveTarget(update)}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          {eventStatus === 'ARCHIVED' ? (
            <p className="text-sm text-muted-foreground">
              This event is archived. Updates are read-only.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Remove update?</AlertDialogTitle>
          <AlertDialogDescription>
            {removeTarget ? `“${removeTarget.title}” will no longer be shown on this event.` : null}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleRemoveConfirm()}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}