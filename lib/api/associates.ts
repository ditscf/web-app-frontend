import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';
import { approvalResultSchema, pendingApplicationsSchema } from '@/lib/api/applications';

const associateDirectorySchema = z.object({
  members: z.array(
    z.object({
      personId: z.string(),
      fellowshipId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      yearOfStudy: z.string(),
    }),
  ),
});

const appointAssociateOfficerResultSchema = z.object({
  office: z.enum([
    'CHAIRMAN',
    'VICE_CHAIRMAN',
    'GENERAL_SECRETARY',
    'VICE_GENERAL_SECRETARY',
    'TREASURER',
    'VICE_TREASURER',
    'BOARD_MEMBER',
  ]),
  fellowshipId: z.string(),
});

const publicAssociateLeadershipSchema = z.object({
  fellowshipYear: z.object({ label: z.string() }).nullable(),
  executives: z.array(
    z.object({
      office: z.enum([
        'CHAIRMAN',
        'VICE_CHAIRMAN',
        'GENERAL_SECRETARY',
        'VICE_GENERAL_SECRETARY',
        'TREASURER',
        'VICE_TREASURER',
        'BOARD_MEMBER',
        'FELLOWSHIP_CHAIRMAN',
      ]),
      fellowshipId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
    }),
  ),
  board: z.array(
    z.object({
      office: z.enum([
        'CHAIRMAN',
        'VICE_CHAIRMAN',
        'GENERAL_SECRETARY',
        'VICE_GENERAL_SECRETARY',
        'TREASURER',
        'VICE_TREASURER',
        'BOARD_MEMBER',
        'FELLOWSHIP_CHAIRMAN',
      ]),
      fellowshipId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
    }),
  ),
});

export type PublicAssociateLeadership = z.infer<typeof publicAssociateLeadershipSchema>;

const associateLookupSchema = z.object({
  personId: z.string(),
  fellowshipId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  membershipStatus: z.literal('ASSOCIATE'),
  onboarded: z.boolean(),
});

export type AssociateLookup = z.infer<typeof associateLookupSchema>;

export async function lookupAssociateMember(fellowshipId: string): Promise<AssociateLookup> {
  const { data } = await apiClient.get(
    `/v1/associates/lookup/${encodeURIComponent(fellowshipId)}`,
  );
  return parseResponse(associateLookupSchema, data);
}

export function getAssociateLookupBlocker(member: AssociateLookup): string | null {
  if (!member.onboarded) return 'This associate has not finished onboarding.';
  return null;
}

export async function fetchAssociateLeadershipAuthenticated(): Promise<PublicAssociateLeadership> {
  const { data } = await apiClient.get('/v1/associates/leadership');
  return parseResponse(publicAssociateLeadershipSchema, data);
}

export async function listAssociateDirectory() {
  const { data } = await apiClient.get('/v1/associates/directory');
  return parseResponse(associateDirectorySchema, data);
}

export async function listAssociatePendingApplications() {
  const { data } = await apiClient.get('/v1/associates/applications/list');
  return parseResponse(pendingApplicationsSchema, data).applications;
}

export async function approveAssociateApplication(applicationId: string) {
  const { data } = await apiClient.post(
    `/v1/associates/applications/${encodeURIComponent(applicationId)}/approval`,
  );
  return parseResponse(approvalResultSchema, data);
}

export async function appointAssociateOfficer(
  fellowshipId: string,
  office: z.infer<typeof appointAssociateOfficerResultSchema>['office'],
) {
  const { data } = await apiClient.post('/v1/associates/officers/appoint', {
    fellowshipId,
    office,
  });
  return parseResponse(appointAssociateOfficerResultSchema, data);
}

export async function fetchPublicAssociateLeadership(): Promise<PublicAssociateLeadership> {
  const { data } = await apiClient.get('/v1/public/associate-leadership', {
    skipUnauthenticatedHandler: true,
  });
  return parseResponse(publicAssociateLeadershipSchema, data);
}