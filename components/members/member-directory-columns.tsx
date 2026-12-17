'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MemberDirectoryRow, MemberDirectorySortBy } from '@/lib/api/members';
import { formatProfileResidency } from '@/lib/residency-display';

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
  sortBy: MemberDirectorySortBy,
  sortOrder: 'asc' | 'desc',
  column: MemberDirectorySortBy,
): false | 'asc' | 'desc' {
  return sortBy === column ? sortOrder : false;
}

export function createMemberDirectoryColumns(options: {
  sortBy: MemberDirectorySortBy;
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: MemberDirectorySortBy) => void;
}): ColumnDef<MemberDirectoryRow>[] {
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
      accessorKey: 'studyClass',
      header: () => (
        <SortHeader
          label="Class"
          sorted={columnSorted(options.sortBy, options.sortOrder, 'studyClass')}
          onToggle={() => options.onSortChange('studyClass')}
        />
      ),
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue('studyClass')}</span>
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
      id: 'residency',
      header: 'Residency',
      cell: ({ row }) => (
        <span className="text-sm">{formatProfileResidency(row.original)}</span>
      ),
    },
    {
      id: 'talents',
      header: 'Talents',
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.talents.length > 0 ? row.original.talents.join(', ') : '—'}
        </span>
      ),
    },
  ];
}