'use client';

import { useCallback, useMemo } from 'react';
import type { PaginationState, SortingState } from '@tanstack/react-table';
import { createMinistryRosterColumns } from '@/components/ministries/ministry-roster-columns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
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
import type {
  MinistryMembersSortBy,
  MinistryMembersSortOrder,
  MinistryPerson,
} from '@/lib/api/ministries';
import { studyClasses } from '@/lib/onboarding-options';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export const MINISTRY_ROSTER_CLASS_ALL = 'all';

const SORT_COLUMN_ID: Record<MinistryMembersSortBy, string> = {
  lastName: 'name',
  fellowshipId: 'fellowshipId',
  studyClass: 'studyClass',
  since: 'since',
};

export function MinistryRosterTable({
  rows,
  total,
  page,
  pageSize,
  totalPages,
  sortBy,
  sortOrder,
  searchInput,
  studyClassFilter,
  hasActiveFilters,
  filteredEmpty,
  onSearchInputChange,
  onStudyClassFilterChange,
  onResetFilters,
  isLoading,
  leaderPersonId,
  canRemove,
  isWorking,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onRemove,
}: {
  rows: MinistryPerson[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sortBy: MinistryMembersSortBy;
  sortOrder: MinistryMembersSortOrder;
  searchInput: string;
  studyClassFilter: string;
  hasActiveFilters: boolean;
  /** True when the current API query applies search or class filters. */
  filteredEmpty: boolean;
  onSearchInputChange: (value: string) => void;
  onStudyClassFilterChange: (value: string) => void;
  onResetFilters: () => void;
  isLoading: boolean;
  leaderPersonId: string | null;
  canRemove: boolean;
  isWorking: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (sortBy: MinistryMembersSortBy, sortOrder: MinistryMembersSortOrder) => void;
  onRemove: (member: MinistryPerson) => void;
}) {
  const handleColumnSort = useCallback(
    (nextSortBy: MinistryMembersSortBy) => {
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
      createMinistryRosterColumns({
        sortBy,
        sortOrder,
        onSortChange: handleColumnSort,
        leaderPersonId,
        canRemove,
        isWorking,
        onRemove,
      }),
    [
      canRemove,
      handleColumnSort,
      isWorking,
      leaderPersonId,
      onRemove,
      sortBy,
      sortOrder,
    ],
  );

  const pagination: PaginationState = useMemo(
    () => ({ pageIndex: Math.max(0, page - 1), pageSize }),
    [page, pageSize],
  );

  const sorting: SortingState = useMemo(
    () => [
      {
        id: SORT_COLUMN_ID[sortBy],
        desc: sortOrder === 'desc',
      },
    ],
    [sortBy, sortOrder],
  );

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(page * pageSize, total);
  const canPrevious = page > 1;
  const canNext = totalPages > 0 && page < totalPages;

  const toolbar = (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold tracking-normal text-foreground normal-case">
          Roster
        </h3>
        {!isLoading ? (
          <Badge variant="secondary" className="font-normal normal-case tracking-normal">
            {total} {total === 1 ? 'member' : 'members'}
          </Badge>
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:justify-end">
        <Input
          id="ministry-roster-search"
          value={searchInput}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder="Search name or ID"
          autoComplete="off"
          className="h-9 w-full sm:w-[12rem] lg:w-[14rem]"
          aria-label="Search by name or Fellowship ID"
        />
        <Select value={studyClassFilter} onValueChange={onStudyClassFilterChange}>
          <SelectTrigger
            id="ministry-roster-study-class"
            className="h-9 w-full sm:w-[11rem] lg:w-[12.5rem]"
            aria-label="Study class"
          >
            <SelectValue placeholder="All classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={MINISTRY_ROSTER_CLASS_ALL}>All classes</SelectItem>
            {studyClasses.map((studyClass) => (
              <SelectItem key={studyClass} value={studyClass}>
                {studyClass}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 shrink-0 normal-case tracking-normal"
            onClick={onResetFilters}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );

  const emptyMessage = filteredEmpty
    ? 'No members match. Try a different search or class.'
    : 'No members yet. When you add members, they will appear here.';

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
        toolbar={toolbar}
        caption="Ministry roster with name, Fellowship ID, class, and date joined"
        emptyMessage={emptyMessage}
        className="border-0 shadow-none"
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {total === 0
            ? 'No members to display'
            : `Showing ${rangeStart}–${rangeEnd} of ${total}`}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm whitespace-nowrap text-muted-foreground">Rows per page</span>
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