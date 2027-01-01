import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const yearStatusSchema = z.enum(['OPEN', 'CLOSED', 'ARCHIVED']);

const offeringSchema = z.object({
  id: z.string(),
  offeredOn: z.string(),
  amountTzs: z.number().int(),
  secretAmountTzs: z.number().int(),
  updatedAt: z.string(),
});

const offeringsListSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  offerings: z.array(offeringSchema),
  totalTzs: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

const offeringChangedSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  offering: offeringSchema,
});

const offeringRemovedSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  offering: z.object({
    id: z.string(),
    offeredOn: z.string(),
    amountTzs: z.number().int(),
    secretAmountTzs: z.number().int(),
  }),
  removedAt: z.string(),
});

const offeringsSeriesSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  points: z.array(
    z.object({
      offeredOn: z.string(),
      amountTzs: z.number().int(),
      secretAmountTzs: z.number().int(),
    }),
  ),
});

export type OfferingsList = z.infer<typeof offeringsListSchema>;
export type OfferingView = z.infer<typeof offeringSchema>;
export type OfferingsSeries = z.infer<typeof offeringsSeriesSchema>;
export type OfferingSeriesPoint = OfferingsSeries['points'][number];

export function offeringDayTotal(row: Pick<OfferingView, 'amountTzs' | 'secretAmountTzs'>): number {
  return row.amountTzs + row.secretAmountTzs;
}

export interface ListOfferingsParams {
  page?: number;
  pageSize?: number;
}

export async function listOfferings(
  params: ListOfferingsParams = {},
): Promise<OfferingsList> {
  const { data } = await apiClient.get('/v1/offerings/list', { params });
  return parseResponse(offeringsListSchema, data);
}

export async function getOfferingsSeries(): Promise<OfferingsSeries> {
  const { data } = await apiClient.get('/v1/offerings/series');
  return parseResponse(offeringsSeriesSchema, data);
}

export async function upsertOffering(input: {
  offeredOn: string;
  amountTzs: number;
  secretAmountTzs: number;
}): Promise<z.infer<typeof offeringChangedSchema>> {
  const { data } = await apiClient.put('/v1/offerings', input);
  return parseResponse(offeringChangedSchema, data);
}

export async function removeOffering(
  offeringId: string,
): Promise<z.infer<typeof offeringRemovedSchema>> {
  const { data } = await apiClient.delete(
    `/v1/offerings/${encodeURIComponent(offeringId)}`,
  );
  return parseResponse(offeringRemovedSchema, data);
}