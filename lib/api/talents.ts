import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const talentSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().nullable(),
});

export type Talent = z.infer<typeof talentSchema>;

export async function listTalents(): Promise<Talent[]> {
  const { data } = await apiClient.get('/v1/talents/list');
  const parsed = parseResponse(
    z.object({ talents: z.array(talentSchema) }),
    data,
  );
  return parsed.talents;
}

const myTalentRowSchema = z.object({
  talent: talentSchema,
  since: z.string(),
});

export async function listOwnTalents(): Promise<z.infer<typeof myTalentRowSchema>[]> {
  const { data } = await apiClient.get('/v1/talents/mine');
  const parsed = parseResponse(
    z.object({ talents: z.array(myTalentRowSchema) }),
    data,
  );
  return parsed.talents;
}