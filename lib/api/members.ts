import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const memberLookupSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  membershipStatus: z.enum(['ACTIVE', 'ASSOCIATE']),
  onboarded: z.boolean(),
});

export type MemberLookup = z.infer<typeof memberLookupSchema>;

/** Confirms who a Fellowship ID belongs to. Names and status only; no email, phone, or date of birth. */
export async function lookupMember(fellowshipId: string): Promise<MemberLookup> {
  const { data } = await apiClient.get(`/v1/members/lookup/${encodeURIComponent(fellowshipId)}`);
  return parseResponse(memberLookupSchema, data);
}

/** Matches the add and appoint refusals, so the caller can stop before those requests. */
export function getLookupActionBlocker(
  member: MemberLookup,
  action: 'appoint' | 'add' | 'appointEvent',
): string | null {
  if (member.membershipStatus !== 'ACTIVE') {
    if (action === 'appoint') return 'Only an Active Member can lead a ministry.';
    if (action === 'appointEvent') {
      return 'Only an Active Member can hold an event committee role.';
    }
    return 'Only an Active Member can be added to a ministry.';
  }
  if (!member.onboarded) return 'This member has not finished onboarding.';
  return null;
}

export type MemberDirectorySortBy =
  | 'lastName'
  | 'fellowshipId'
  | 'studyClass'
  | 'yearOfStudy';
export type MemberDirectorySortOrder = 'asc' | 'desc';

export interface MemberDirectoryFilters {
  q?: string;
  studyClass?: string;
  residencyType?: 'IN_CAMPUS' | 'OFF_CAMPUS';
  campusBlock?:
    | 'BLOCK_1'
    | 'BLOCK_2'
    | 'BLOCK_3'
    | 'BLOCK_4'
    | 'BLOCK_5'
    | 'RAFIKI_HOSTELS';
  talentId?: string;
}

export interface MemberDirectoryListParams extends MemberDirectoryFilters {
  page?: number;
  pageSize?: number;
  sortBy?: MemberDirectorySortBy;
  sortOrder?: MemberDirectorySortOrder;
}

const directoryRowSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  studyClass: z.string(),
  yearOfStudy: z.string(),
  residencyType: z.enum(['IN_CAMPUS', 'OFF_CAMPUS']).nullable(),
  campusBlock: z
    .enum([
      'BLOCK_1',
      'BLOCK_2',
      'BLOCK_3',
      'BLOCK_4',
      'BLOCK_5',
      'RAFIKI_HOSTELS',
    ])
    .nullable(),
  offCampusLocation: z.string().nullable(),
  talents: z.array(z.string()),
});

export type MemberDirectoryRow = z.infer<typeof directoryRowSchema>;

export const directoryListSchema = z.object({
  members: z.array(directoryRowSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type MemberDirectoryList = z.infer<typeof directoryListSchema>;

export const directorySummarySchema = z.object({
  total: z.number().int().nonnegative(),
  byStudyClass: z.array(
    z.object({
      studyClass: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  byYearAndClass: z.array(
    z.object({
      yearOfStudy: z.string(),
      studyClass: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  byResidencyType: z.array(
    z.object({
      residencyType: z.enum(['IN_CAMPUS', 'OFF_CAMPUS']),
      count: z.number().int().nonnegative(),
    }),
  ),
  byCampusBlock: z.array(
    z.object({
      campusBlock: z.enum([
        'BLOCK_1',
        'BLOCK_2',
        'BLOCK_3',
        'BLOCK_4',
        'BLOCK_5',
        'RAFIKI_HOSTELS',
      ]),
      count: z.number().int().nonnegative(),
    }),
  ),
  byTalent: z.array(
    z.object({
      talentId: z.string(),
      talentName: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
});

export type MemberDirectorySummary = z.infer<typeof directorySummarySchema>;

export function toFilterParams(filters: MemberDirectoryFilters): Record<string, string> {
  const params: Record<string, string> = {};
  const q = filters.q?.trim();
  if (q) params.q = q;
  if (filters.studyClass) params.studyClass = filters.studyClass;
  if (filters.residencyType) params.residencyType = filters.residencyType;
  if (filters.campusBlock) params.campusBlock = filters.campusBlock;
  if (filters.talentId) params.talentId = filters.talentId;
  return params;
}

export function toListParams(params: MemberDirectoryListParams = {}): Record<string, string> {
  const query = toFilterParams(params);
  if (params.page != null) query.page = String(params.page);
  if (params.pageSize != null) query.pageSize = String(params.pageSize);
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  return query;
}

export async function listMembers(
  params: MemberDirectoryListParams = {},
): Promise<MemberDirectoryList> {
  const { data } = await apiClient.get('/v1/members/list', {
    params: toListParams(params),
  });
  return parseResponse(directoryListSchema, data);
}

export async function getMemberSummary(
  filters: MemberDirectoryFilters = {},
): Promise<MemberDirectorySummary> {
  const { data } = await apiClient.get('/v1/members/summary', {
    params: toFilterParams(filters),
  });
  return parseResponse(directorySummarySchema, data);
}