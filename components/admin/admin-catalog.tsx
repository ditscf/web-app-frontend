'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAdminSession } from '@/components/admin/admin-session';
import { ErrorState, LoadingState } from '@/components/dashboard/async-state';
import {
  DashboardPage,
  dashboardCardClassName,
} from '@/components/dashboard/dashboard-page';
import { PageHeader } from '@/components/dashboard/page-header';
import { StatusBadge } from '@/components/dashboard/status-badge';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  createOperatorMinistry,
  createOperatorTalent,
  createOperatorYearEvent,
  deleteOperatorMinistry,
  deleteOperatorTalent,
  listOperatorMinistries,
  listOperatorTalents,
  listOperatorYearEvents,
  updateOperatorEvent,
  deleteOperatorEventCover,
  deleteOperatorMinistryCover,
  updateOperatorMinistry,
  updateOperatorTalent,
  uploadOperatorEventCover,
  uploadOperatorMinistryCover,
  type OperatorFellowshipEvent,
  type OperatorMinistry,
  type OperatorTalent,
} from '@/lib/api/operator';
import { EVENT_STATUS_LABELS } from '@/lib/auth/responsibility-labels';
type CatalogSection = 'ministries' | 'talents' | 'events';

const SECTIONS: { id: CatalogSection; label: string; hint: string }[] = [
  {
    id: 'ministries',
    label: 'Ministries',
    hint: 'Onboarding and ministry rosters use this list.',
  },
  {
    id: 'talents',
    label: 'Talents',
    hint: 'Welfare and coordination skills; separate from ministries.',
  },
  {
    id: 'events',
    label: 'Fellowship events',
    hint: 'Year-scoped events officers run in the dashboard.',
  },
];

export function AdminCatalog() {
  const { selectedYear } = useAdminSession();
  const [section, setSection] = useState<CatalogSection>('ministries');
  const [ministries, setMinistries] = useState<OperatorMinistry[] | null>(null);
  const [talents, setTalents] = useState<OperatorTalent[] | null>(null);
  const [events, setEvents] = useState<OperatorFellowshipEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [ministryDialog, setMinistryDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; ministry: OperatorMinistry } | null
  >(null);
  const [talentDialog, setTalentDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; talent: OperatorTalent } | null
  >(null);
  const [eventDialog, setEventDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; event: OperatorFellowshipEvent } | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'ministry'; item: OperatorMinistry }
    | { type: 'talent'; item: OperatorTalent }
    | null
  >(null);

  const load = useCallback(async () => {
    if (!selectedYear && section === 'events') {
      setEvents([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      if (section === 'ministries') {
        setMinistries(await listOperatorMinistries());
      } else if (section === 'talents') {
        setTalents(await listOperatorTalents());
      } else if (selectedYear) {
        const result = await listOperatorYearEvents(selectedYear.id);
        setEvents(result.events);
      }
    } catch (caught) {
      setError(getUserFacingMessage(caught));
    } finally {
      setIsLoading(false);
    }
  }, [section, selectedYear]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeHint = SECTIONS.find((row) => row.id === section)?.hint ?? '';
  const yearOpen = selectedYear?.status === 'OPEN';

  return (
    <DashboardPage className="admin-dashboard">
      <PageHeader
        title="Catalog"
        description="Add ministries and talents for onboarding, and fellowship events for the selected year. Seed scripts are no longer required for day-to-day changes."
      />

      <CatalogSectionBar
        section={section}
        setSection={setSection}
        hint={activeHint}
        canAddEvent={Boolean(selectedYear && yearOpen)}
        onAdd={() => {
          if (section === 'ministries') setMinistryDialog({ mode: 'create' });
          if (section === 'talents') setTalentDialog({ mode: 'create' });
          if (section === 'events') setEventDialog({ mode: 'create' });
        }}
        addDisabled={section === 'events' && (!selectedYear || !yearOpen)}
      />

      <Card className={dashboardCardClassName}>
        <CardContent className="p-0">
          {error ? (
            <div className="p-6">
              <ErrorState message={error} onRetry={() => void load()} />
            </div>
          ) : isLoading ? (
            <CatalogLoading />
          ) : section === 'ministries' && ministries ? (
            <MinistriesTable
              rows={ministries}
              onEdit={(ministry) => setMinistryDialog({ mode: 'edit', ministry })}
              onDelete={(ministry) => setDeleteTarget({ type: 'ministry', item: ministry })}
              onCoverChange={async (ministryId, file) => {
                await uploadOperatorMinistryCover(ministryId, file);
                await load();
              }}
              onCoverRemove={async (ministryId) => {
                await deleteOperatorMinistryCover(ministryId);
                await load();
              }}
            />
          ) : section === 'talents' && talents ? (
            <TalentsTable
              rows={talents}
              onEdit={(talent) => setTalentDialog({ mode: 'edit', talent })}
              onDelete={(talent) => setDeleteTarget({ type: 'talent', item: talent })}
            />
          ) : section === 'events' && events ? (
            <EventsTable
              rows={events}
              yearLabel={selectedYear?.label}
              yearOpen={yearOpen}
              onEdit={(event) => setEventDialog({ mode: 'edit', event })}
              onCoverChange={async (eventId, file) => {
                await uploadOperatorEventCover(eventId, file);
                await load();
              }}
              onCoverRemove={async (eventId) => {
                await deleteOperatorEventCover(eventId);
                await load();
              }}
            />
          ) : null}
        </CardContent>
      </Card>

      <NameDialog
        open={ministryDialog !== null}
        title={
          ministryDialog?.mode === 'edit' ? 'Rename ministry' : 'Add ministry'
        }
        description="Members choose ministries during onboarding."
        initialName={
          ministryDialog?.mode === 'edit' ? ministryDialog.ministry.name : ''
        }
        onClose={() => setMinistryDialog(null)}
        onSubmit={async (name) => {
          if (ministryDialog?.mode === 'edit') {
            await updateOperatorMinistry(ministryDialog.ministry.id, name);
            toast.success('Ministry updated');
          } else {
            await createOperatorMinistry(name);
            toast.success('Ministry added');
          }
          setMinistryDialog(null);
          await load();
        }}
      />

      <TalentDialog
        open={talentDialog !== null}
        mode={talentDialog?.mode ?? 'create'}
        talent={talentDialog?.mode === 'edit' ? talentDialog.talent : null}
        onClose={() => setTalentDialog(null)}
        onSaved={async () => {
          setTalentDialog(null);
          await load();
        }}
      />

      <EventDialog
        open={eventDialog !== null}
        mode={eventDialog?.mode ?? 'create'}
        event={eventDialog?.mode === 'edit' ? eventDialog.event : null}
        yearId={selectedYear?.id}
        onClose={() => setEventDialog(null)}
        onSaved={async () => {
          setEventDialog(null);
          await load();
        }}
      />

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            if (deleteTarget.type === 'ministry') {
              await deleteOperatorMinistry(deleteTarget.item.id);
              toast.success('Ministry removed');
            } else {
              await deleteOperatorTalent(deleteTarget.item.id);
              toast.success('Talent removed');
            }
            setDeleteTarget(null);
            await load();
          } catch (caught) {
            toast.error("We couldn't remove that entry", {
              description: getUserFacingMessage(caught),
            });
          }
        }}
      />
    </DashboardPage>
  );
}

function CatalogSectionBar({
  section,
  setSection,
  hint,
  onAdd,
  addDisabled,
  canAddEvent,
}: {
  section: CatalogSection;
  setSection: (value: CatalogSection) => void;
  hint: string;
  onAdd: () => void;
  addDisabled: boolean;
  canAddEvent: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((row) => (
          <Button
            key={row.id}
            type="button"
            size="sm"
            variant={section === row.id ? 'default' : 'outline'}
            className="rounded-full"
            onClick={() => setSection(row.id)}
          >
            {row.label}
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:items-end">
        <p className="text-sm text-muted-foreground">{hint}</p>
        {section === 'events' && !canAddEvent ? (
          <p className="text-xs text-muted-foreground">
            Pick an open year in the header to add events. Closed years stay
            read-only.
          </p>
        ) : null}
        {section !== 'events' || canAddEvent ? (
          <Button type="button" size="sm" disabled={addDisabled} onClick={onAdd}>
            <Plus size={16} aria-hidden />
            Add {section === 'ministries' ? 'ministry' : section === 'talents' ? 'talent' : 'event'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function CatalogLoading() {
  return (
    <div className="p-6">
      <LoadingState label="Loading catalog" />
    </div>
  );
}

function CoverUploadCell({
  hasCover,
  onUpload,
  onRemove,
}: {
  hasCover: boolean;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="max-w-44 text-xs"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          try {
            await onUpload(file);
            toast.success('Cover updated');
          } catch (error) {
            toast.error(getUserFacingMessage(toApiError(error)));
          } finally {
            event.target.value = '';
          }
        }}
      />
      {hasCover ? (
        <Button
          type="button"
          variant="link"
          className="h-auto justify-start p-0 text-xs"
          onClick={() => {
            void onRemove()
              .then(() => toast.success('Cover removed'))
              .catch((error) => toast.error(getUserFacingMessage(toApiError(error))));
          }}
        >
          Remove cover
        </Button>
      ) : null}
    </div>
  );
}

function MinistriesTable({
  rows,
  onEdit,
  onDelete,
  onCoverChange,
  onCoverRemove,
}: {
  rows: OperatorMinistry[];
  onEdit: (row: OperatorMinistry) => void;
  onDelete: (row: OperatorMinistry) => void;
  onCoverChange: (ministryId: string, file: File) => Promise<void>;
  onCoverRemove: (ministryId: string) => Promise<void>;
}) {
  if (rows.length === 0) {
    return <EmptyCatalog message="No ministries yet. Add the first one above." />;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Cover</TableHead>
          <TableHead className="text-right">Members</TableHead>
          <TableHead className="text-right">Leaders</TableHead>
          <TableHead className="w-[7rem]" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-medium">{row.name}</TableCell>
            <TableCell>
              <CoverUploadCell
                hasCover={row.coverStorageKey !== null}
                onUpload={(file) => onCoverChange(row.id, file)}
                onRemove={() => onCoverRemove(row.id)}
              />
            </TableCell>
            <TableCell className="text-right tabular-nums">{row.activeMemberCount}</TableCell>
            <TableCell className="text-right tabular-nums">{row.currentLeaderCount}</TableCell>
            <TableCell>
              <RowActions
                onEdit={() => onEdit(row)}
                onDelete={() => onDelete(row)}
                deleteDisabled={row.activeMemberCount > 0 || row.currentLeaderCount > 0}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function TalentsTable({
  rows,
  onEdit,
  onDelete,
}: {
  rows: OperatorTalent[];
  onEdit: (row: OperatorTalent) => void;
  onDelete: (row: OperatorTalent) => void;
}) {
  if (rows.length === 0) {
    return <EmptyCatalog message="No talents yet. Add skills members can declare." />;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Category</TableHead>
          <TableHead className="text-right">Members</TableHead>
          <TableHead className="w-[7rem]" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-medium">{row.name}</TableCell>
            <TableCell className="text-muted-foreground">
              {row.category ?? '—'}
            </TableCell>
            <TableCell className="text-right tabular-nums">{row.activeMemberCount}</TableCell>
            <TableCell>
              <RowActions
                onEdit={() => onEdit(row)}
                onDelete={() => onDelete(row)}
                deleteDisabled={row.activeMemberCount > 0}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function EventsTable({
  rows,
  yearLabel,
  yearOpen,
  onEdit,
  onCoverChange,
  onCoverRemove,
}: {
  rows: OperatorFellowshipEvent[];
  yearLabel?: string;
  yearOpen: boolean;
  onEdit: (row: OperatorFellowshipEvent) => void;
  onCoverChange: (eventId: string, file: File) => Promise<void>;
  onCoverRemove: (eventId: string) => Promise<void>;
}) {
  if (rows.length === 0) {
    return (
      <EmptyCatalog
        message={
          yearLabel
            ? `No events recorded for ${yearLabel} yet.`
            : 'Select a fellowship year in the header.'
        }
      />
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Cover</TableHead>
          <TableHead>Venue</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-[4rem]" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const canEdit = row.status === 'ACTIVE' && yearOpen;
          return (
            <TableRow key={row.id}>
              <TableCell className="font-medium">{row.name}</TableCell>
              <TableCell>
                <CoverUploadCell
                  hasCover={row.coverStorageKey !== null}
                  onUpload={(file) => onCoverChange(row.id, file)}
                  onRemove={() => onCoverRemove(row.id)}
                />
              </TableCell>
              <TableCell className="text-muted-foreground">
                {row.venue ?? '—'}
              </TableCell>
              <TableCell>
                <StatusBadge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>
                  {row.status === 'ARCHIVED'
                    ? 'Archived'
                    : EVENT_STATUS_LABELS[row.status]}
                </StatusBadge>
              </TableCell>
              <TableCell>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  disabled={!canEdit}
                  aria-label={`Edit ${row.name}`}
                  onClick={() => onEdit(row)}
                >
                  <Pencil size={16} />
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function RowActions({
  onEdit,
  onDelete,
  deleteDisabled,
}: {
  onEdit: () => void;
  onDelete: () => void;
  deleteDisabled: boolean;
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button type="button" variant="ghost" size="icon" className="size-8" onClick={onEdit}>
        <Pencil size={16} aria-hidden />
        <span className="sr-only">Edit</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 text-destructive hover:text-destructive"
        disabled={deleteDisabled}
        onClick={onDelete}
      >
        <Trash2 size={16} aria-hidden />
        <span className="sr-only">Delete</span>
      </Button>
    </div>
  );
}

function EmptyCatalog({ message }: { message: string }) {
  return <p className="p-6 text-sm text-muted-foreground">{message}</p>;
}

function NameDialog({
  open,
  title,
  description,
  initialName,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  description: string;
  initialName: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) setName(initialName);
  }, [open, initialName]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Enter a name.');
      return;
    }
    setIsSaving(true);
    try {
      await onSubmit(trimmed);
    } catch (caught) {
      const apiError = toApiError(caught);
      if (apiError.kind !== 'unauthenticated') {
        toast.error("We couldn't save that", {
          description: getUserFacingMessage(caught),
        });
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && !isSaving && onClose()}>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="catalog-name">Name</Label>
            <Input
              id="catalog-name"
              value={name}
              onChange={(change) => setName(change.target.value)}
              disabled={isSaving}
              autoFocus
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

function TalentDialog({
  open,
  mode,
  talent,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  talent: OperatorTalent | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(talent?.name ?? '');
      setCategory(talent?.category ?? '');
    }
  }, [open, talent]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Enter a name.');
      return;
    }
    setIsSaving(true);
    try {
      const trimmedCategory = category.trim();
      if (mode === 'edit' && talent) {
        await updateOperatorTalent(talent.id, {
          name: trimmedName,
          category: trimmedCategory === '' ? null : trimmedCategory,
        });
        toast.success('Talent updated');
      } else {
        await createOperatorTalent({
          name: trimmedName,
          category: trimmedCategory || undefined,
        });
        toast.success('Talent added');
      }
      await onSaved();
    } catch (caught) {
      const apiError = toApiError(caught);
      if (apiError.kind !== 'unauthenticated') {
        toast.error("We couldn't save that talent", {
          description: getUserFacingMessage(caught),
        });
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && !isSaving && onClose()}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {mode === 'edit' ? 'Edit talent' : 'Add talent'}
        </AlertDialogTitle>
        <AlertDialogDescription>
          Optional category groups talents in onboarding, for example Sports or
          Music.
        </AlertDialogDescription>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="talent-name">Name</Label>
            <Input
              id="talent-name"
              value={name}
              onChange={(change) => setName(change.target.value)}
              disabled={isSaving}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="talent-category">Category (optional)</Label>
            <Input
              id="talent-category"
              value={category}
              onChange={(change) => setCategory(change.target.value)}
              disabled={isSaving}
              placeholder="Sports"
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

function EventDialog({
  open,
  mode,
  event,
  yearId,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  event: OperatorFellowshipEvent | null;
  yearId?: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(event?.name ?? '');
      setVenue(event?.venue ?? '');
    }
  }, [open, event]);

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Enter the event name.');
      return;
    }
    setIsSaving(true);
    try {
      const trimmedVenue = venue.trim();
      if (mode === 'edit' && event) {
        await updateOperatorEvent(event.id, {
          name: trimmedName,
          venue: trimmedVenue === '' ? null : trimmedVenue,
        });
        toast.success('Event updated');
      } else if (yearId) {
        await createOperatorYearEvent(yearId, {
          name: trimmedName,
          venue: trimmedVenue || undefined,
        });
        toast.success('Event created');
      }
      await onSaved();
    } catch (caught) {
      const apiError = toApiError(caught);
      if (apiError.kind !== 'unauthenticated') {
        toast.error("We couldn't save the event", {
          description: getUserFacingMessage(caught),
        });
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && !isSaving && onClose()}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {mode === 'edit' ? 'Edit event' : 'Create event'}
        </AlertDialogTitle>
        <AlertDialogDescription>
          New events start ACTIVE. Appoint committees from the member dashboard.
        </AlertDialogDescription>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="event-name">Name</Label>
            <Input
              id="event-name"
              value={name}
              onChange={(change) => setName(change.target.value)}
              disabled={isSaving}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="event-venue">Venue (optional)</Label>
            <Input
              id="event-venue"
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

function DeleteConfirmDialog({
  target,
  onClose,
  onConfirm,
}: {
  target:
    | { type: 'ministry'; item: OperatorMinistry }
    | { type: 'talent'; item: OperatorTalent }
    | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const label = target?.type === 'ministry' ? 'ministry' : 'talent';
  const name = target?.item.name ?? '';

  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(isOpen) => !isOpen && !isDeleting && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogTitle>Remove {label}?</AlertDialogTitle>
        <AlertDialogDescription>
          <strong className="text-foreground">{name}</strong> will disappear from
          onboarding lists. You can only remove entries with no current members
          {target?.type === 'ministry' ? ' or leaders' : ''}.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={() => {
              setIsDeleting(true);
              void onConfirm().finally(() => setIsDeleting(false));
            }}
          >
            {isDeleting ? 'Removing…' : 'Remove'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}