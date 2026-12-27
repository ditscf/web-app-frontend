import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const residencyPayloadSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('IN_CAMPUS'),
    campusBlock: z.enum([
      'BLOCK_1',
      'BLOCK_2',
      'BLOCK_3',
      'BLOCK_4',
      'BLOCK_5',
      'RAFIKI_HOSTELS',
    ]),
  }),
  z.object({
    type: z.literal('OFF_CAMPUS'),
    offCampusLocation: z.string().min(2).max(120),
  }),
]);

export type OnboardingResidency = z.infer<typeof residencyPayloadSchema>;

const onboardingResultSchema = z.object({
  onboardingCompleted: z.literal(true),
  residencyCaptured: z.boolean(),
  ministries: z.array(z.object({ id: z.string(), name: z.string() })),
  talents: z.array(
    z.object({ id: z.string(), name: z.string(), category: z.string().nullable() }),
  ),
});

export type OnboardingResult = z.infer<typeof onboardingResultSchema>;

export interface CompleteOnboardingPayload {
  residency: OnboardingResidency;
  ministryIds: string[];
  talentIds: string[];
}

/** One-time and final: the API refuses a second submission with 409. */
export async function completeOnboarding(
  payload: CompleteOnboardingPayload,
): Promise<OnboardingResult> {
  const { data } = await apiClient.post('/v1/onboarding/complete', payload);
  return parseResponse(onboardingResultSchema, data);
}

export async function completeAssociateOnboarding(): Promise<OnboardingResult> {
  const { data } = await apiClient.post('/v1/onboarding/associate-complete');
  return parseResponse(onboardingResultSchema, data);
}