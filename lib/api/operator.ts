import { z } from 'zod';
import { pendingApplicationsSchema, type PendingApplication } from '@/lib/api/applications';
import { apiClient, parseResponse } from '@/lib/api/client';
import {
  directoryListSchema,
  directorySummarySchema,
  toFilterParams,
  toListParams,
  type MemberDirectoryFilters,
  type MemberDirectoryList,
  type MemberDirectoryListParams,
  type MemberDirectorySummary,
} from '@/lib/api/members';

const operatorMeSchema = z.object({
  operatorId: z.string(),
  email: z.string(),
});

const yearStatusSchema = z.object({
  operativeYear: z
    .object({
      id: z.string(),
      label: z.string(),
      status: z.enum(['OPEN', 'CLOSED']),
    })
    .nullable(),
  canOpenYear: z.boolean(),
});

const memberLookupSchema = z.object({
  personId: z.string(),
  email: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
});

const openYearResultSchema = z.object({
  year: z.object({
    id: z.string(),
    label: z.string(),
    status: z.literal('OPEN'),
  }),
  officers: z.array(
    z.object({
      office: z.enum([
        'CHAIRMAN',
        'VICE_CHAIRMAN',
        'GENERAL_SECRETARY',
        'VICE_GENERAL_SECRETARY',
        'TREASURER',
      ]),
      email: z.string(),
      fellowshipId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
    }),
  ),
  openedAt: z.string(),
});

export type OperatorMe = z.infer<typeof operatorMeSchema>;
export type OperatorYearStatus = z.infer<typeof yearStatusSchema>;
export type OperatorMemberLookup = z.infer<typeof memberLookupSchema>;
export type OpenYearResult = z.infer<typeof openYearResultSchema>;

export async function requestOperatorLoginCode(email: string): Promise<string> {
  const { data } = await apiClient.post('/v1/operator/login', { email });
  return parseResponse(z.object({ message: z.string() }), data).message;
}

export async function verifyOperatorLoginCode(
  email: string,
  code: string,
): Promise<OperatorMe> {
  const { data } = await apiClient.post(
    '/v1/operator/login/verify',
    { email, code },
    { skipUnauthenticatedHandler: true },
  );
  return parseResponse(operatorMeSchema, data);
}

export async function getOperatorMe(): Promise<OperatorMe> {
  const { data } = await apiClient.get('/v1/operator/me', {
    skipUnauthenticatedHandler: true,
  });
  return parseResponse(operatorMeSchema, data);
}

export async function logoutOperator(): Promise<void> {
  await apiClient.post('/v1/operator/logout', undefined, {
    skipUnauthenticatedHandler: true,
  });
}

export async function getOperatorYearStatus(): Promise<OperatorYearStatus> {
  const { data } = await apiClient.get('/v1/operator/year');
  return parseResponse(yearStatusSchema, data);
}

export async function lookupOperatorMember(
  q: string,
): Promise<OperatorMemberLookup> {
  const { data } = await apiClient.get('/v1/operator/members/lookup', {
    params: { q },
  });
  return parseResponse(memberLookupSchema, data);
}

export async function openOperatorYear(input: {
  yearLabel: string;
  officers: { office: string; email: string }[];
}): Promise<OpenYearResult> {
  const { data } = await apiClient.post('/v1/operator/year/open', input);
  return parseResponse(openYearResultSchema, data);
}

const fellowshipYearStatusSchema = z.enum(['OPEN', 'CLOSED', 'ARCHIVED']);

const operatorYearSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: fellowshipYearStatusSchema,
  startedAt: z.string().nullable(),
  closedAt: z.string().nullable(),
  archivedAt: z.string().nullable(),
});

/** Year summary embedded in catalog/event responses (no lifecycle timestamps). */
const operatorYearRefSchema = operatorYearSchema.pick({
  id: true,
  label: true,
  status: true,
});

const operatorYearsSchema = z.object({
  years: z.array(operatorYearSchema),
});

const operatorYearDetailSchema = z.object({
  year: operatorYearSchema,
  officers: z.array(
    z.object({
      office: z.enum([
        'CHAIRMAN',
        'VICE_CHAIRMAN',
        'GENERAL_SECRETARY',
        'VICE_GENERAL_SECRETARY',
        'TREASURER',
      ]),
      firstName: z.string(),
      lastName: z.string(),
      fellowshipId: z.string().nullable(),
    }),
  ),
});

const operatorOfferingsListSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: fellowshipYearStatusSchema,
  }),
  offerings: z.array(
    z.object({
      id: z.string(),
      offeredOn: z.string(),
      amountTzs: z.number().int(),
      secretAmountTzs: z.number().int(),
      updatedAt: z.string(),
    }),
  ),
  totalTzs: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

const operatorOfferingsSeriesSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: fellowshipYearStatusSchema,
  }),
  points: z.array(
    z.object({
      offeredOn: z.string(),
      amountTzs: z.number().int(),
      secretAmountTzs: z.number().int(),
    }),
  ),
});

export type OperatorYear = z.infer<typeof operatorYearSchema>;
export type OperatorYearRef = z.infer<typeof operatorYearRefSchema>;
export type OperatorYearDetail = z.infer<typeof operatorYearDetailSchema>;
export type OperatorOfferingsList = z.infer<typeof operatorOfferingsListSchema>;
export type OperatorOfferingsSeries = z.infer<typeof operatorOfferingsSeriesSchema>;

export async function listOperatorYears(): Promise<OperatorYear[]> {
  const { data } = await apiClient.get('/v1/operator/years');
  return parseResponse(operatorYearsSchema, data).years;
}

export async function getOperatorYear(yearId: string): Promise<OperatorYearDetail> {
  const { data } = await apiClient.get(`/v1/operator/years/${encodeURIComponent(yearId)}`);
  return parseResponse(operatorYearDetailSchema, data);
}

export type { PendingApplication };

export async function listOperatorPendingApplications(): Promise<PendingApplication[]> {
  const { data } = await apiClient.get('/v1/operator/applications/pending');
  return parseResponse(pendingApplicationsSchema, data).applications;
}

export async function listOperatorMembers(
  params: MemberDirectoryListParams = {},
): Promise<MemberDirectoryList> {
  const { data } = await apiClient.get('/v1/operator/members/list', {
    params: toListParams(params),
  });
  return parseResponse(directoryListSchema, data);
}

export async function getOperatorMemberSummary(
  filters: MemberDirectoryFilters = {},
): Promise<MemberDirectorySummary> {
  const { data } = await apiClient.get('/v1/operator/members/summary', {
    params: toFilterParams(filters),
  });
  return parseResponse(directorySummarySchema, data);
}

export async function listOperatorOfferings(
  yearId: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<OperatorOfferingsList> {
  const { data } = await apiClient.get(
    `/v1/operator/years/${encodeURIComponent(yearId)}/offerings`,
    { params },
  );
  return parseResponse(operatorOfferingsListSchema, data);
}

export async function getOperatorOfferingsSeries(
  yearId: string,
): Promise<OperatorOfferingsSeries> {
  const { data } = await apiClient.get(
    `/v1/operator/years/${encodeURIComponent(yearId)}/offerings/series`,
  );
  return parseResponse(operatorOfferingsSeriesSchema, data);
}

const operatorMinistrySchema = z.object({
  id: z.string(),
  name: z.string(),
  coverStorageKey: z.string().uuid().nullable(),
  coverMimeType: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  activeMemberCount: z.number().int(),
  currentLeaderCount: z.number().int(),
});

const operatorTalentSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  activeMemberCount: z.number().int(),
});

const operatorFellowshipEventSchema = z.object({
  id: z.string(),
  name: z.string(),
  venue: z.string().nullable(),
  coverStorageKey: z.string().uuid().nullable(),
  coverMimeType: z.string().nullable(),
  status: z.enum(['ACTIVE', 'CLOSED', 'ARCHIVED']),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Cover routes return ministry row without catalog list aggregates. */
const operatorMinistryCoverSchema = z.object({
  ministry: operatorMinistrySchema.omit({
    activeMemberCount: true,
    currentLeaderCount: true,
  }),
});

const operatorEventCoverSchema = z.object({
  event: z.object({
    id: z.string(),
    name: z.string(),
    venue: z.string().nullable(),
    status: z.enum(['ACTIVE', 'CLOSED', 'ARCHIVED']),
    coverStorageKey: z.string().uuid().nullable(),
    coverMimeType: z.string().nullable(),
  }),
});

export type OperatorMinistry = z.infer<typeof operatorMinistrySchema>;
export type OperatorTalent = z.infer<typeof operatorTalentSchema>;
export type OperatorFellowshipEvent = z.infer<typeof operatorFellowshipEventSchema>;

export async function listOperatorMinistries(): Promise<OperatorMinistry[]> {
  const { data } = await apiClient.get('/v1/operator/ministries');
  return parseResponse(
    z.object({ ministries: z.array(operatorMinistrySchema) }),
    data,
  ).ministries;
}

export async function createOperatorMinistry(name: string): Promise<OperatorMinistry> {
  const { data } = await apiClient.post('/v1/operator/ministries', { name });
  return parseResponse(
    z.object({ ministry: operatorMinistrySchema }),
    data,
  ).ministry;
}

export async function updateOperatorMinistry(
  ministryId: string,
  name: string,
): Promise<OperatorMinistry> {
  const { data } = await apiClient.patch(
    `/v1/operator/ministries/${encodeURIComponent(ministryId)}`,
    { name },
  );
  return parseResponse(
    z.object({ ministry: operatorMinistrySchema }),
    data,
  ).ministry;
}

export async function deleteOperatorMinistry(ministryId: string): Promise<void> {
  await apiClient.delete(
    `/v1/operator/ministries/${encodeURIComponent(ministryId)}`,
  );
}

export type OperatorMinistryCover = z.infer<
  typeof operatorMinistryCoverSchema
>['ministry'];

export async function uploadOperatorMinistryCover(
  ministryId: string,
  file: File,
): Promise<OperatorMinistryCover> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post(
    `/v1/operator/ministries/${encodeURIComponent(ministryId)}/cover`,
    form,
  );
  return parseResponse(operatorMinistryCoverSchema, data).ministry;
}

export async function deleteOperatorMinistryCover(
  ministryId: string,
): Promise<OperatorMinistryCover> {
  const { data } = await apiClient.delete(
    `/v1/operator/ministries/${encodeURIComponent(ministryId)}/cover`,
  );
  return parseResponse(operatorMinistryCoverSchema, data).ministry;
}

export async function uploadOperatorEventCover(eventId: string, file: File): Promise<void> {
  const form = new FormData();
  form.append('file', file);
  await apiClient.post(`/v1/operator/events/${encodeURIComponent(eventId)}/cover`, form);
}

export async function deleteOperatorEventCover(eventId: string): Promise<void> {
  await apiClient.delete(`/v1/operator/events/${encodeURIComponent(eventId)}/cover`);
}

export async function listOperatorTalents(): Promise<OperatorTalent[]> {
  const { data } = await apiClient.get('/v1/operator/talents');
  return parseResponse(
    z.object({ talents: z.array(operatorTalentSchema) }),
    data,
  ).talents;
}

export async function createOperatorTalent(input: {
  name: string;
  category?: string;
}): Promise<OperatorTalent> {
  const { data } = await apiClient.post('/v1/operator/talents', input);
  return parseResponse(z.object({ talent: operatorTalentSchema }), data).talent;
}

export async function updateOperatorTalent(
  talentId: string,
  input: { name?: string; category?: string | null },
): Promise<OperatorTalent> {
  const { data } = await apiClient.patch(
    `/v1/operator/talents/${encodeURIComponent(talentId)}`,
    input,
  );
  return parseResponse(z.object({ talent: operatorTalentSchema }), data).talent;
}

export async function deleteOperatorTalent(talentId: string): Promise<void> {
  await apiClient.delete(`/v1/operator/talents/${encodeURIComponent(talentId)}`);
}

export async function listOperatorYearEvents(yearId: string): Promise<{
  fellowshipYear: OperatorYearRef;
  events: OperatorFellowshipEvent[];
}> {
  const { data } = await apiClient.get(
    `/v1/operator/years/${encodeURIComponent(yearId)}/events`,
  );
  return parseResponse(
    z.object({
      fellowshipYear: operatorYearRefSchema,
      events: z.array(operatorFellowshipEventSchema),
    }),
    data,
  );
}

export async function createOperatorYearEvent(
  yearId: string,
  input: { name: string; venue?: string },
): Promise<OperatorFellowshipEvent> {
  const { data } = await apiClient.post(
    `/v1/operator/years/${encodeURIComponent(yearId)}/events`,
    input,
  );
  return parseResponse(
    z.object({ event: operatorFellowshipEventSchema }),
    data,
  ).event;
}

export async function updateOperatorEvent(
  eventId: string,
  input: { name?: string; venue?: string | null },
): Promise<OperatorFellowshipEvent> {
  const { data } = await apiClient.patch(
    `/v1/operator/events/${encodeURIComponent(eventId)}`,
    input,
  );
  return parseResponse(
    z.object({ event: operatorFellowshipEventSchema }),
    data,
  ).event;
}
