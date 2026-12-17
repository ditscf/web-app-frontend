import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';
import type { OnboardingResidency } from '@/lib/api/onboarding';

const talentSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().nullable(),
});

const profileSchema = z.object({
  personId: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string(),
  class: z.string(),
  course: z.string(),
  yearOfStudy: z.string(),
  dateOfBirth: z.string(),
  fellowshipId: z.string(),
  membershipStatus: z.enum(['ACTIVE', 'ASSOCIATE']),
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
  talents: z.array(talentSummarySchema),
});

export type Profile = z.infer<typeof profileSchema>;

export type EditableProfileField =
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'class'
  | 'course'
  | 'yearOfStudy';

export type ProfileChanges = Partial<Pick<Profile, EditableProfileField>> & {
  residency?: OnboardingResidency;
};

export async function getProfile(): Promise<Profile> {
  const { data } = await apiClient.get('/v1/profile/view');
  return parseResponse(profileSchema, data);
}

export async function updateProfile(changes: ProfileChanges): Promise<Profile> {
  const { data } = await apiClient.patch('/v1/profile/update', changes);
  return parseResponse(profileSchema, data);
}

const emailChangeRequestedSchema = z.object({
  message: z.string(),
  expiresAt: z.string(),
});

export type EmailChangeRequested = z.infer<typeof emailChangeRequestedSchema>;

export async function requestEmailChange(newEmail: string): Promise<EmailChangeRequested> {
  const { data } = await apiClient.post('/v1/profile/email/request', { newEmail });
  return parseResponse(emailChangeRequestedSchema, data);
}

export async function confirmEmailChange(code: string): Promise<Profile> {
  const { data } = await apiClient.post('/v1/profile/email/confirm', { code });
  return parseResponse(profileSchema, data);
}