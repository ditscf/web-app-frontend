import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const eventRoleSchema = z.enum(['EVENT_CHAIRMAN', 'EVENT_TREASURER', 'EVENT_SECRETARY']);
const eventStatusSchema = z.enum(['ACTIVE', 'CLOSED', 'ARCHIVED']);

const committeeMemberSchema = z.object({
  role: eventRoleSchema,
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  since: z.string(),
});

const eventSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  venue: z.string().nullable(),
  coverStorageKey: z.string().uuid().nullable(),
  coverMimeType: z.string().nullable(),
  status: eventStatusSchema,
  committee: z.array(committeeMemberSchema),
});

const eventsListSchema = z.object({
  operativeYear: z
    .object({ id: z.string(), label: z.string(), status: z.enum(['OPEN', 'CLOSED']) })
    .nullable(),
  events: z.array(eventSummarySchema),
});

const eventYearRefSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(['OPEN', 'CLOSED', 'ARCHIVED']),
});

const eventDetailSchema = z.object({
  event: eventSummarySchema,
  fellowshipYear: eventYearRefSchema,
});

const ownEventsSchema = z.object({
  events: z.array(
    z.object({
      event: eventSummarySchema,
      fellowshipYear: eventYearRefSchema,
      joinSource: z.enum(['SELF', 'COMMITTEE']),
      since: z.string(),
      until: z.string().nullable(),
    }),
  ),
});

const yearHistorySchema = z.object({
  years: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      status: z.enum(['OPEN', 'CLOSED', 'ARCHIVED']),
      startedAt: z.string().nullable(),
      closedAt: z.string().nullable(),
      archivedAt: z.string().nullable(),
    }),
  ),
});

const yearEventsSchema = z.object({
  fellowshipYear: eventYearRefSchema,
  events: z.array(eventSummarySchema),
});

const createdEventSchema = z.object({
  event: z.object({
    id: z.string(),
    name: z.string(),
    venue: z.string().nullable(),
    status: eventStatusSchema,
    fellowshipYear: z.object({ id: z.string(), label: z.string() }),
  }),
});

const committeeAppointmentSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  role: eventRoleSchema,
  holder: z.object({
    personId: z.string(),
    fellowshipId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    since: z.string(),
  }),
  replaced: z
    .object({
      personId: z.string(),
      fellowshipId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
    })
    .nullable(),
});

const joinSourceSchema = z.enum(['SELF', 'COMMITTEE']);

const participantMemberSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string(),
  studyClass: z.string(),
  course: z.string(),
  membershipStatus: z.enum(['ACTIVE', 'ASSOCIATE']),
  joinSource: joinSourceSchema,
  since: z.string().optional(),
});

const attendeeKindSchema = z.enum(['MEMBER', 'GUEST']);

const eventAttendeeSchema = z.object({
  attendeeKind: attendeeKindSchema,
  guestId: z.string().nullable(),
  personId: z.string().nullable(),
  fellowshipId: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string(),
  studyClass: z.string().nullable(),
  course: z.string().nullable(),
  membershipStatus: z.enum(['ACTIVE', 'ASSOCIATE']).nullable(),
  joinSource: joinSourceSchema.nullable(),
  note: z.string().nullable(),
  since: z.string(),
});

const participantMeSchema = z.object({
  event: z.object({
    id: z.string(),
    name: z.string(),
    status: eventStatusSchema,
  }),
  participation: z
    .object({
      personId: z.string(),
      fellowshipId: z.string(),
      joinSource: joinSourceSchema,
      since: z.string(),
    })
    .nullable(),
});

const participantsListSchema = z.object({
  event: z.object({
    id: z.string(),
    name: z.string(),
    status: eventStatusSchema,
    venue: z.string().nullable(),
  }),
  attendees: z.array(eventAttendeeSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type EventParticipantsSortBy =
  | 'lastName'
  | 'fellowshipId'
  | 'membershipStatus'
  | 'joinSource'
  | 'since';
export type EventParticipantsSortOrder = 'asc' | 'desc';
export type EventParticipantJoinSource = z.infer<typeof joinSourceSchema>;
export type EventAttendeeKind = z.infer<typeof attendeeKindSchema>;

export interface EventParticipantsListParams {
  q?: string;
  joinSource?: EventParticipantJoinSource;
  attendeeKind?: EventAttendeeKind;
  page?: number;
  pageSize?: number;
  sortBy?: EventParticipantsSortBy;
  sortOrder?: EventParticipantsSortOrder;
}

const participantLookupSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  membershipStatus: z.enum(['ACTIVE', 'ASSOCIATE']),
});

const participantChangedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string() }),
  participant: participantMemberSchema.partial({ since: true }),
  removedAt: z.string().optional(),
});

const updatedEventSchema = z.object({
  event: z.object({
    id: z.string(),
    name: z.string(),
    venue: z.string().nullable(),
    status: eventStatusSchema,
  }),
});

const statusChangeSchema = z.object({
  event: z.object({
    id: z.string(),
    name: z.string(),
    status: z.enum(['CLOSED', 'ARCHIVED']),
  }),
});

export type EventRole = z.infer<typeof eventRoleSchema>;
export type EventStatus = z.infer<typeof eventStatusSchema>;
export type EventSummary = z.infer<typeof eventSummarySchema>;
export type EventDetail = z.infer<typeof eventDetailSchema>;
export type OwnEvents = z.infer<typeof ownEventsSchema>;
export type YearHistory = z.infer<typeof yearHistorySchema>;
export type YearEvents = z.infer<typeof yearEventsSchema>;
export type EventsList = z.infer<typeof eventsListSchema>;
export type CommitteeAppointment = z.infer<typeof committeeAppointmentSchema>;
export type EventAttendee = z.infer<typeof eventAttendeeSchema>;
/** @deprecated Use EventAttendee — roster rows include members and guests. */
export type EventParticipant = EventAttendee;
export type EventParticipants = z.infer<typeof participantsListSchema>;

const guestChangedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string() }),
  guest: z.object({
    guestId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    phone: z.string(),
    note: z.string().nullable(),
    since: z.string(),
  }),
  removedAt: z.string().optional(),
});
export type EventParticipantLookup = z.infer<typeof participantLookupSchema>;

export async function listEvents(): Promise<EventsList> {
  const { data } = await apiClient.get('/v1/events/list');
  return parseResponse(eventsListSchema, data);
}

export async function getEvent(eventId: string): Promise<EventDetail> {
  const { data } = await apiClient.get(`/v1/events/${encodeURIComponent(eventId)}`);
  return parseResponse(eventDetailSchema, data);
}

export async function listOwnEvents(): Promise<OwnEvents> {
  const { data } = await apiClient.get('/v1/events/mine');
  return parseResponse(ownEventsSchema, data);
}

export async function listYearHistory(): Promise<YearHistory> {
  const { data } = await apiClient.get('/v1/events/history/years');
  return parseResponse(yearHistorySchema, data);
}

export async function listEventsForYear(yearId: string): Promise<YearEvents> {
  const { data } = await apiClient.get(
    `/v1/events/history/years/${encodeURIComponent(yearId)}`,
  );
  return parseResponse(yearEventsSchema, data);
}

export async function createEvent(input: {
  name: string;
  venue?: string;
}): Promise<z.infer<typeof createdEventSchema>> {
  const { data } = await apiClient.post('/v1/events/new', input);
  return parseResponse(createdEventSchema, data);
}

export async function appointEventCommittee(
  eventId: string,
  role: EventRole,
  fellowshipId: string,
): Promise<CommitteeAppointment> {
  const { data } = await apiClient.post(`/v1/events/${encodeURIComponent(eventId)}/committee`, {
    role,
    fellowshipId,
  });
  return parseResponse(committeeAppointmentSchema, data);
}

export async function lookupEventParticipant(
  eventId: string,
  fellowshipId: string,
): Promise<EventParticipantLookup> {
  const { data } = await apiClient.get(
    `/v1/events/${encodeURIComponent(eventId)}/participants/lookup/${encodeURIComponent(fellowshipId)}`,
  );
  return parseResponse(participantLookupSchema, data);
}

export async function getEventParticipantMe(
  eventId: string,
): Promise<z.infer<typeof participantMeSchema>> {
  const { data } = await apiClient.get(
    `/v1/events/${encodeURIComponent(eventId)}/participants/me`,
  );
  return parseResponse(participantMeSchema, data);
}

export async function listEventParticipants(
  eventId: string,
  params: EventParticipantsListParams = {},
): Promise<EventParticipants> {
  const query: Record<string, string> = {};
  if (params.q) query.q = params.q;
  if (params.joinSource) query.joinSource = params.joinSource;
  if (params.attendeeKind) query.attendeeKind = params.attendeeKind;
  if (params.page != null) query.page = String(params.page);
  if (params.pageSize != null) query.pageSize = String(params.pageSize);
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  const { data } = await apiClient.get(
    `/v1/events/${encodeURIComponent(eventId)}/participants/list`,
    { params: query },
  );
  return parseResponse(participantsListSchema, data);
}

export async function joinEvent(
  eventId: string,
): Promise<z.infer<typeof participantChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/participants/join`,
  );
  return parseResponse(participantChangedSchema, data);
}

export async function withdrawFromEvent(
  eventId: string,
): Promise<z.infer<typeof participantChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/participants/withdraw`,
  );
  return parseResponse(participantChangedSchema, data);
}

export async function addEventParticipant(
  eventId: string,
  fellowshipId: string,
): Promise<z.infer<typeof participantChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/participants/add`,
    { fellowshipId },
  );
  return parseResponse(participantChangedSchema, data);
}

export async function removeEventParticipant(
  eventId: string,
  fellowshipId: string,
): Promise<z.infer<typeof participantChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/participants/remove`,
    { fellowshipId },
  );
  return parseResponse(participantChangedSchema, data);
}

export async function addEventGuest(
  eventId: string,
  input: {
    firstName: string;
    lastName: string;
    phone: string;
    note?: string;
  },
): Promise<z.infer<typeof guestChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/guests/add`,
    input,
  );
  return parseResponse(guestChangedSchema, data);
}

export async function removeEventGuest(
  eventId: string,
  guestId: string,
): Promise<z.infer<typeof guestChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/guests/remove`,
    { guestId },
  );
  return parseResponse(guestChangedSchema, data);
}

export async function updateEvent(
  eventId: string,
  input: { name?: string; venue?: string | null },
): Promise<z.infer<typeof updatedEventSchema>> {
  const { data } = await apiClient.patch(`/v1/events/${encodeURIComponent(eventId)}/update`, input);
  return parseResponse(updatedEventSchema, data);
}

export async function closeEvent(eventId: string): Promise<z.infer<typeof statusChangeSchema>> {
  const { data } = await apiClient.post(`/v1/events/${encodeURIComponent(eventId)}/close`);
  return parseResponse(statusChangeSchema, data);
}

export async function archiveEvent(eventId: string): Promise<z.infer<typeof statusChangeSchema>> {
  const { data } = await apiClient.post(`/v1/events/${encodeURIComponent(eventId)}/archive`);
  return parseResponse(statusChangeSchema, data);
}

const eventUpdateAuthorSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
});

const eventUpdateSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  author: eventUpdateAuthorSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

const eventUpdatesListSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  updates: z.array(eventUpdateSchema),
});

const eventUpdateChangedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  update: eventUpdateSchema,
});

const eventUpdateRemovedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string() }),
  update: z.object({ id: z.string(), title: z.string() }),
  removedAt: z.string(),
});

export type EventUpdate = z.infer<typeof eventUpdateSchema>;
export type EventUpdatesList = z.infer<typeof eventUpdatesListSchema>;

export async function listEventUpdates(eventId: string): Promise<EventUpdatesList> {
  const { data } = await apiClient.get(
    `/v1/events/${encodeURIComponent(eventId)}/updates/list`,
  );
  return parseResponse(eventUpdatesListSchema, data);
}

export async function createEventUpdate(
  eventId: string,
  input: { title: string; body: string },
): Promise<z.infer<typeof eventUpdateChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/updates/new`,
    input,
  );
  return parseResponse(eventUpdateChangedSchema, data);
}

export async function removeEventUpdate(
  eventId: string,
  updateId: string,
): Promise<z.infer<typeof eventUpdateRemovedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/updates/${encodeURIComponent(updateId)}/remove`,
  );
  return parseResponse(eventUpdateRemovedSchema, data);
}

const contributionPaymentSchema = z.object({
  id: z.string(),
  amountTzs: z.number().int(),
  note: z.string().nullable(),
  recordedAt: z.string(),
});

const contributionRowSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  membershipStatus: z.enum(['ACTIVE', 'ASSOCIATE']),
  pledgeTzs: z.number().int(),
  paidTzs: z.number().int(),
  outstandingTzs: z.number().int(),
  payments: z.array(contributionPaymentSchema),
});

const contributionsListSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  rows: z.array(contributionRowSchema),
  totals: z.object({
    pledgeTzs: z.number().int(),
    paidTzs: z.number().int(),
    outstandingTzs: z.number().int(),
  }),
});

const pledgeChangedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  person: z.object({
    personId: z.string(),
    fellowshipId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
  }),
  pledgeTzs: z.number().int(),
  paidTzs: z.number().int(),
  outstandingTzs: z.number().int(),
});

const paymentChangedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  person: z.object({
    personId: z.string(),
    fellowshipId: z.string(),
    firstName: z.string(),
    lastName: z.string(),
  }),
  payment: contributionPaymentSchema,
  pledgeTzs: z.number().int(),
  paidTzs: z.number().int(),
  outstandingTzs: z.number().int(),
});

const paymentRemovedSchema = z.object({
  event: z.object({ id: z.string(), name: z.string(), status: eventStatusSchema }),
  payment: z.object({
    id: z.string(),
    personId: z.string(),
    amountTzs: z.number().int(),
  }),
  removedAt: z.string(),
});

export type EventContributions = z.infer<typeof contributionsListSchema>;
export type ContributionRow = z.infer<typeof contributionRowSchema>;

export async function listEventContributions(eventId: string): Promise<EventContributions> {
  const { data } = await apiClient.get(
    `/v1/events/${encodeURIComponent(eventId)}/contributions`,
  );
  return parseResponse(contributionsListSchema, data);
}

export async function setEventPledge(
  eventId: string,
  fellowshipId: string,
  amountTzs: number,
): Promise<z.infer<typeof pledgeChangedSchema>> {
  const { data } = await apiClient.put(
    `/v1/events/${encodeURIComponent(eventId)}/contributions/${encodeURIComponent(fellowshipId)}/pledge`,
    { amountTzs },
  );
  return parseResponse(pledgeChangedSchema, data);
}

export async function recordEventPayment(
  eventId: string,
  fellowshipId: string,
  input: { amountTzs: number; note?: string },
): Promise<z.infer<typeof paymentChangedSchema>> {
  const { data } = await apiClient.post(
    `/v1/events/${encodeURIComponent(eventId)}/contributions/${encodeURIComponent(fellowshipId)}/payments`,
    input,
  );
  return parseResponse(paymentChangedSchema, data);
}

export async function removeEventPayment(
  eventId: string,
  paymentId: string,
): Promise<z.infer<typeof paymentRemovedSchema>> {
  const { data } = await apiClient.delete(
    `/v1/events/${encodeURIComponent(eventId)}/contributions/payments/${encodeURIComponent(paymentId)}`,
  );
  return parseResponse(paymentRemovedSchema, data);
}
