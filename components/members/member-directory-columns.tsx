'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MemberDirectoryRow } from '@/lib/api/members';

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
      className="-ml-3 h-8 font-medium tracking-wider uppercase"
      onClick={onToggle}
    >
      {label}
      <Icon className="ml-1 size-3.5 text-muted-foreground" />
    </Button>
  );
}

export function createMemberDirectoryColumns(options: {
  sortBy: 'lastName' | 'fellowshipId';
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: 'lastName' | 'fellowshipId') => void;
}): ColumnDef<MemberDirectoryRow>[] {
  const nameSorted =
    options.sortBy === 'lastName' ? options.sortOrder : false;
  const idSorted =
    options.sortBy === 'fellowshipId' ? options.sortOrder : false;

  return [
    {
      id: 'name',
      accessorFn: (row) => `${row.lastName} ${row.firstName}`,
      header: () => (
        <SortHeader
          label="Name"
          sorted={nameSorted}
          onToggle={() => options.onSortChange('lastName')}
        />
      ),
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.firstName} {row.original.lastName}
        </span>
      ),
    },
    {
      accessorKey: 'fellowshipId',
      header: () => (
        <SortHeader
          label="Fellowship ID"
          sorted={idSorted}
          onToggle={() => options.onSortChange('fellowshipId')}
        />
      ),
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('fellowshipId')}</span>
      ),
    },
  ];
}