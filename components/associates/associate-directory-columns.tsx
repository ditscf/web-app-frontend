'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type {
  AssociateDirectoryRow,
  AssociateDirectorySortBy,
} from '@/lib/api/associates';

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
  sortBy: AssociateDirectorySortBy,
  sortOrder: 'asc' | 'desc',
  column: AssociateDirectorySortBy,
): false | 'asc' | 'desc' {
  return sortBy === column ? sortOrder : false;
}

export function createAssociateDirectoryColumns(options: {
  sortBy: AssociateDirectorySortBy;
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: AssociateDirectorySortBy) => void;
}): ColumnDef<AssociateDirectoryRow>[] {
  return [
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
        <span className="font-medium text-foreground">
          {row.original.firstName} {row.original.lastName}
        </span>
      ),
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
      accessorKey: 'yearOfStudy',
      header: () => (
        <SortHeader
          label="Intake year"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'yearOfStudy')}
          onToggle={() => options.onSortChange('yearOfStudy')}
        />
      ),
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue('yearOfStudy')}</span>
      ),
    },
    {
      accessorKey: 'phone',
      header: 'Phone',
      cell: ({ row }) => (
        <span className="text-sm tabular-nums whitespace-nowrap">{row.getValue('phone')}</span>
      ),
    },
  ];
}