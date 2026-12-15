import {
  listEventParticipants,
  type EventParticipant,
  type EventParticipantsListParams,
} from '@/lib/api/events';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type EventParticipantsExportFormat = 'csv' | 'pdf';

const EXPORT_HEADERS = [
  'Name',
  'Type',
  'Phone',
  'Fellowship ID',
  'Class',
  'Course',
  'Status',
  'Participation',
  'Note',
] as const;

const generatedDateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' });

function eventParticipantsExportFilename(
  eventName: string,
  extension: EventParticipantsExportFormat,
): string {
  const slug = eventName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const date = new Date().toISOString().slice(0, 10);
  return `${slug || 'event'}-participants-${date}.${extension}`;
}

function participationExportLabel(row: EventParticipant): string {
  if (row.attendeeKind === 'GUEST') return 'Guest';
  if (row.joinSource === 'COMMITTEE') return 'Committee';
  return 'Joined';
}

function participantExportCells(participant: EventParticipant): string[] {
  return [
    `${participant.firstName} ${participant.lastName}`.trim(),
    participant.attendeeKind === 'GUEST' ? 'Guest' : 'Member',
    participant.phone,
    participant.fellowshipId ?? '',
    participant.studyClass ?? '',
    participant.course ?? '',
    participant.attendeeKind === 'GUEST'
      ? 'Guest'
      : (participant.membershipStatus ?? ''),
    participationExportLabel(participant),
    participant.note ?? '',
  ];
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function fetchAllEventParticipants(
  eventId: string,
  params: Omit<EventParticipantsListParams, 'page' | 'pageSize'>,
): Promise<EventParticipant[]> {
  const pageSize = 100;
  const collected: EventParticipant[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const result = await listEventParticipants(eventId, {
      ...params,
      page,
      pageSize,
    });
    collected.push(...result.attendees);
    totalPages = result.totalPages;
    page += 1;
  }

  return collected;
}

export function downloadEventParticipantsCsv(
  eventName: string,
  participants: EventParticipant[],
): void {
  const header = EXPORT_HEADERS.map(escapeCsvCell).join(',');
  const body = participants
    .map((participant) => participantExportCells(participant).map(escapeCsvCell).join(','))
    .join('\n');
  const csv = `${header}\n${body}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  triggerBlobDownload(blob, eventParticipantsExportFilename(eventName, 'csv'));
}

export function downloadEventParticipantsPdf(
  eventName: string,
  participants: EventParticipant[],
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFontSize(14);
  doc.text(eventName, 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(
    `Participant roster — ${generatedDateFormat.format(new Date())}`,
    14,
    22,
  );
  doc.setTextColor(0);

  autoTable(doc, {
    head: [EXPORT_HEADERS.slice()],
    body: participants.map((participant) => participantExportCells(participant)),
    startY: 28,
    styles: { fontSize: 9, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: [16, 67, 102], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 14, right: 14 },
  });

  doc.save(eventParticipantsExportFilename(eventName, 'pdf'));
}

export function downloadEventParticipants(
  format: EventParticipantsExportFormat,
  eventName: string,
  participants: EventParticipant[],
): void {
  if (format === 'pdf') {
    downloadEventParticipantsPdf(eventName, participants);
    return;
  }
  downloadEventParticipantsCsv(eventName, participants);
}