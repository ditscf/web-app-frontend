'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import type { MinistryMembersSortBy, MinistryPerson } from '@/lib/api/ministries';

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
  sortBy: MinistryMembersSortBy,
  sortOrder: 'asc' | 'desc',
  column: MinistryMembersSortBy,
): false | 'asc' | 'desc' {
  return sortBy === column ? sortOrder : false;
}

export function createMinistryRosterColumns(options: {
  sortBy: MinistryMembersSortBy;
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: MinistryMembersSortBy) => void;
  leaderPersonId: string | null;
  canRemove: boolean;
  isWorking: boolean;
  onRemove: (member: MinistryPerson) => void;
}): ColumnDef<MinistryPerson>[] {
  const columns: ColumnDef<MinistryPerson>[] = [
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
      cell: ({ row }) => {
        const isLeader = row.original.personId === options.leaderPersonId;
        return (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">
              {row.original.firstName} {row.original.lastName}
            </span>
            {isLeader ? <StatusBadge tone="accent">Leader</StatusBadge> : null}
          </div>
        );
      },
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
        <span className="font-mono text-sm tabular-nums">{row.getValue('fellowshipId')}</span>
      ),
    },
    {
      accessorKey: 'studyClass',
      header: () => (
        <SortHeader
          label="Class"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'studyClass')}
          onToggle={() => options.onSortChange('studyClass')}
        />
      ),
      cell: ({ row }) => <span className="text-sm">{row.getValue('studyClass')}</span>,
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
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {sinceFormat.format(new Date(row.original.since))}
        </span>
      ),
    },
  ];

  if (options.canRemove) {
    columns.push({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const isLeader = row.original.personId === options.leaderPersonId;
        if (isLeader) return null;
        return (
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
        );
      },
    });
  }

  return columns;
}