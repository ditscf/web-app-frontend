'use client';

import { useCallback, useMemo, useState } from 'react';
import type { PaginationState, SortingState } from '@tanstack/react-table';
import { ChevronDown, Download } from 'lucide-react';
import { toast } from 'sonner';
import { createEventParticipantsColumns } from '@/components/events/event-participants-columns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  EventParticipant,
  EventParticipantsListParams,
  EventParticipantsSortBy,
  EventParticipantsSortOrder,
} from '@/lib/api/events';
import { getUserFacingMessage } from '@/lib/api/errors';
import {
  downloadEventParticipants,
  fetchAllEventParticipants,
  type EventParticipantsExportFormat,
} from '@/lib/event-participants-export';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export const EVENT_PARTICIPANTS_JOIN_ALL = 'all';
export const EVENT_ATTENDEE_KIND_ALL = 'all';

const SORT_COLUMN_ID: Record<EventParticipantsSortBy, string> = {
  lastName: 'name',
  fellowshipId: 'fellowshipId',
  membershipStatus: 'membershipStatus',
  joinSource: 'participation',
  since: 'since',
};

export function EventParticipantsTable({
  eventId,
  eventName,
  exportListParams,
  rows,
  total,
  page,
  pageSize,
  totalPages,
  sortBy,
  sortOrder,
  searchInput,
  joinSourceFilter,
  attendeeKindFilter,
  hasActiveFilters,
  filteredEmpty,
  onSearchInputChange,
  onJoinSourceFilterChange,
  onAttendeeKindFilterChange,
  onResetFilters,
  isLoading,
  canRemove,
  isWorking,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onRemove,
}: {
  eventId: string;
  eventName: string;
  exportListParams: Omit<EventParticipantsListParams, 'page' | 'pageSize'>;
  rows: EventParticipant[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sortBy: EventParticipantsSortBy;
  sortOrder: EventParticipantsSortOrder;
  searchInput: string;
  joinSourceFilter: string;
  attendeeKindFilter: string;
  hasActiveFilters: boolean;
  filteredEmpty: boolean;
  onSearchInputChange: (value: string) => void;
  onJoinSourceFilterChange: (value: string) => void;
  onAttendeeKindFilterChange: (value: string) => void;
  onResetFilters: () => void;
  isLoading: boolean;
  canRemove: boolean;
  isWorking: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (
    sortBy: EventParticipantsSortBy,
    sortOrder: EventParticipantsSortOrder,
  ) => void;
  onRemove: (participant: EventParticipant) => void;
}) {
  const [isExporting, setIsExporting] = useState(false);

  const handleDownload = useCallback(
    async (format: EventParticipantsExportFormat) => {
      if (isExporting || total === 0) return;
      setIsExporting(true);
      try {
        const participants = await fetchAllEventParticipants(eventId, exportListParams);
        downloadEventParticipants(format, eventName, participants);
        const formatLabel = format === 'pdf' ? 'PDF' : 'CSV';
        toast.success(
          participants.length === 1
            ? `Downloaded 1 participant (${formatLabel})`
            : `Downloaded ${participants.length} participants (${formatLabel})`,
        );
      } catch (error: unknown) {
        toast.error("We couldn't download the participant list", {
          description: getUserFacingMessage(error),
        });
      } finally {
        setIsExporting(false);
      }
    },
    [eventId, eventName, exportListParams, isExporting, total],
  );
  const handleColumnSort = useCallback(
    (nextSortBy: EventParticipantsSortBy) => {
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
      createEventParticipantsColumns({
        sortBy,
        sortOrder,
        onSortChange: handleColumnSort,
        canRemove,
        isWorking,
        onRemove,
      }),
    [canRemove, handleColumnSort, isWorking, onRemove, sortBy, sortOrder],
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
          Participant roster
        </h3>
        {!isLoading ? (
          <Badge variant="secondary" className="font-normal normal-case tracking-normal">
            {total} {total === 1 ? 'participant' : 'participants'}
          </Badge>
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:justify-end">
        <Input
          id="event-participant-search"
          value={searchInput}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder="Search name or ID"
          autoComplete="off"
          className="h-9 w-full sm:w-[12rem] lg:w-[14rem]"
          aria-label="Search by name or Fellowship ID"
        />
        <Select value={attendeeKindFilter} onValueChange={onAttendeeKindFilterChange}>
          <SelectTrigger
            id="event-attendee-kind"
            className="h-9 w-full sm:w-[10rem] lg:w-[11rem]"
            aria-label="Attendee type"
          >
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EVENT_ATTENDEE_KIND_ALL}>All types</SelectItem>
            <SelectItem value="MEMBER">Members</SelectItem>
            <SelectItem value="GUEST">Guests</SelectItem>
          </SelectContent>
        </Select>
        <Select value={joinSourceFilter} onValueChange={onJoinSourceFilterChange}>
          <SelectTrigger
            id="event-participant-join-source"
            className="h-9 w-full sm:w-[11rem] lg:w-[12.5rem]"
            aria-label="Participation type"
            disabled={attendeeKindFilter === 'GUEST'}
          >
            <SelectValue placeholder="All participation" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EVENT_PARTICIPANTS_JOIN_ALL}>All participation</SelectItem>
            <SelectItem value="SELF">Joined</SelectItem>
            <SelectItem value="COMMITTEE">Committee</SelectItem>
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 shrink-0 gap-2 normal-case tracking-normal"
              disabled={isLoading || isExporting || total === 0}
              aria-label="Download participant list"
            >
              <Download className="size-4" aria-hidden />
              {isExporting ? 'Downloading…' : 'Download'}
              <ChevronDown className="size-3.5 opacity-60" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem
              className="normal-case tracking-normal"
              onClick={() => void handleDownload('pdf')}
            >
              PDF
            </DropdownMenuItem>
            <DropdownMenuItem
              className="normal-case tracking-normal"
              onClick={() => void handleDownload('csv')}
            >
              CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  const emptyMessage = filteredEmpty
    ? 'No attendees match. Try a different search or filter.'
  : 'No attendees yet. Members can join; the chairman can add members by Fellowship ID or guests by name.';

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
        caption="Event participants with name, Fellowship ID, phone, status, participation type, and date joined"
        emptyMessage={emptyMessage}
        className="border-0 shadow-none"
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {total === 0
            ? 'No participants to display'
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