'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type {
  EventParticipant,
  EventParticipantsSortBy,
} from '@/lib/api/events';

const sinceFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

function SortHeader({
  label,
  sorted,
  onToggle,
}: {
  label: string;
  sorted: false | 'asc' | 'desc';
  onToggle: () => void;
}) {
  const Icon =
    sorted === 'asc'
      ? ArrowUpIcon
      : sorted === 'desc'
        ? ArrowDownIcon
        : ChevronsUpDownIcon;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 px-2 text-xs font-medium tracking-wider text-foreground uppercase hover:bg-muted/80"
      onClick={onToggle}
    >
      {label}
      <Icon className="ml-1 size-3.5 shrink-0 text-muted-foreground" />
    </Button>
  );
}

function columnSorted(
  sortBy: EventParticipantsSortBy,
  sortOrder: 'asc' | 'desc',
  column: EventParticipantsSortBy,
): false | 'asc' | 'desc' {
  return sortBy === column ? sortOrder : false;
}

function participationLabel(row: EventParticipant): string {
  if (row.attendeeKind === 'GUEST') return 'Guest';
  if (row.joinSource === 'COMMITTEE') return 'Committee';
  return 'Joined';
}

function statusLabel(row: EventParticipant): string {
  if (row.attendeeKind === 'GUEST') return 'Guest';
  return row.membershipStatus ?? '—';
}

function typeLabel(row: EventParticipant): string {
  return row.attendeeKind === 'GUEST' ? 'Guest' : 'Member';
}

export function createEventParticipantsColumns(options: {
  sortBy: EventParticipantsSortBy;
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: EventParticipantsSortBy) => void;
  canRemove: boolean;
  isWorking: boolean;
  onRemove: (participant: EventParticipant) => void;
}): ColumnDef<EventParticipant>[] {
  const columns: ColumnDef<EventParticipant>[] = [
    {
      id: 'name',
      accessorFn: (row) => `${row.lastName} ${row.firstName}`,
      header: () => (
        <SortHeader
          label="Name"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'lastName')}
          onToggle={() => options.onSortChange('lastName')}
        />
      ),
      cell: ({ row }) => (
        <div className="grid gap-0.5">
          <span className="font-medium text-foreground">
            {row.original.firstName} {row.original.lastName}
          </span>
          {row.original.note ? (
            <span className="text-xs text-muted-foreground">{row.original.note}</span>
          ) : null}
        </div>
      ),
    },
    {
      id: 'attendeeKind',
      accessorFn: (row) => row.attendeeKind,
      header: () => (
        <span className="px-2 text-xs font-medium tracking-wider text-foreground uppercase">
          Type
        </span>
      ),
      cell: ({ row }) => <span className="text-sm">{typeLabel(row.original)}</span>,
    },
    {
      accessorKey: 'fellowshipId',
      header: () => (
        <SortHeader
          label="Fellowship ID"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'fellowshipId')}
          onToggle={() => options.onSortChange('fellowshipId')}
        />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-sm tabular-nums">
          {row.original.fellowshipId ?? '—'}
        </span>
      ),
    },
    {
      accessorKey: 'phone',
      header: () => (
        <span className="px-2 text-xs font-medium tracking-wider text-foreground uppercase">
          Phone
        </span>
      ),
      cell: ({ row }) => (
        <span className="text-sm tabular-nums">{row.getValue('phone')}</span>
      ),
    },
    {
      accessorKey: 'membershipStatus',
      header: () => (
        <SortHeader
          label="Status"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'membershipStatus')}
          onToggle={() => options.onSortChange('membershipStatus')}
        />
      ),
      cell: ({ row }) => <span className="text-sm">{statusLabel(row.original)}</span>,
    },
    {
      id: 'participation',
      accessorFn: (row) => row.joinSource,
      header: () => (
        <SortHeader
          label="Participation"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'joinSource')}
          onToggle={() => options.onSortChange('joinSource')}
        />
      ),
      cell: ({ row }) => (
        <span className="text-sm">{participationLabel(row.original)}</span>
      ),
    },
    {
      id: 'since',
      accessorFn: (row) => row.since,
      header: () => (
        <SortHeader
          label="Date joined"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'since')}
          onToggle={() => options.onSortChange('since')}
        />
      ),
      cell: ({ row }) =>
        row.original.since ? (
          <span className="text-sm text-muted-foreground">
            {sinceFormat.format(new Date(row.original.since))}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        ),
    },
  ];

  if (options.canRemove) {
    columns.push({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="normal-case tracking-normal text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={options.isWorking}
          onClick={() => options.onRemove(row.original)}
        >
          Remove
        </Button>
      ),
    });
  }

  return columns;
}