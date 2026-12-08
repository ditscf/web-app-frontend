'use client';

import { useCallback, useMemo } from 'react';
import type { PaginationState, SortingState } from '@tanstack/react-table';
import { createMemberDirectoryColumns } from '@/components/members/member-directory-columns';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MemberDirectoryRow } from '@/lib/api/members';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export function MemberDirectoryTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
  sortBy,
  sortOrder,
  isLoading,
  onPageChange,
  onPageSizeChange,
  onSortChange,
}: {
  rows: MemberDirectoryRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sortBy: 'lastName' | 'fellowshipId';
  sortOrder: 'asc' | 'desc';
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (sortBy: 'lastName' | 'fellowshipId', sortOrder: 'asc' | 'desc') => void;
}) {
  const handleColumnSort = useCallback(
    (nextSortBy: 'lastName' | 'fellowshipId') => {
      if (sortBy === nextSortBy) {
        onSortChange(nextSortBy, sortOrder === 'asc' ? 'desc' : 'asc');
        return;
      }
      onSortChange(nextSortBy, 'asc');
    },
    [onSortChange, sortBy, sortOrder],
  );

  const columns = useMemo(
    () =>
      createMemberDirectoryColumns({
        sortBy,
        sortOrder,
        onSortChange: handleColumnSort,
      }),
    [handleColumnSort, sortBy, sortOrder],
  );

  const pagination: PaginationState = useMemo(
    () => ({ pageIndex: Math.max(0, page - 1), pageSize }),
    [page, pageSize],
  );

  const sorting: SortingState = useMemo(
    () =>
      sortBy === 'fellowshipId'
        ? [{ id: 'fellowshipId', desc: sortOrder === 'desc' }]
        : [{ id: 'name', desc: sortOrder === 'desc' }],
    [sortBy, sortOrder],
  );

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(page * pageSize, total);
  const canPrevious = page > 1;
  const canNext = totalPages > 0 && page < totalPages;

  return (
    <div className="grid gap-4">
      <DataTable
        columns={columns}
        data={rows}
        pageCount={totalPages}
        pagination={pagination}
        onPaginationChange={() => undefined}
        sorting={sorting}
        onSortingChange={() => undefined}
        isLoading={isLoading}
        emptyMessage="No members match. Try a different name, Fellowship ID, or filter."
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {total === 0
            ? 'No members'
            : `Showing ${rangeStart}–${rangeEnd} of ${total}`}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Rows</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => onPageSizeChange(Number(value))}
            >
              <SelectTrigger className="h-9 w-[4.5rem]" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canPrevious || isLoading}
                  onClick={() => onPageChange(page - 1)}
                >
                  Previous
                </Button>
              </PaginationItem>
              <PaginationItem>
                <span className="px-2 text-sm text-muted-foreground">
                  Page {totalPages === 0 ? 0 : page} of {totalPages}
                </span>
              </PaginationItem>
              <PaginationItem>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canNext || isLoading}
                  onClick={() => onPageChange(page + 1)}
                >
                  Next
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  );
}