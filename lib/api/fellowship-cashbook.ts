import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const yearStatusSchema = z.enum(['OPEN', 'CLOSED', 'ARCHIVED']);
const entryTypeSchema = z.enum(['INCOME', 'EXPENSE']);

const entrySchema = z.object({
  id: z.string(),
  entryType: entryTypeSchema,
  incomeCategory: z.string().nullable(),
  expenseCategory: z.string().nullable(),
  amountTzs: z.number().int(),
  occurredOn: z.string(),
  description: z.string().nullable(),
  updatedAt: z.string(),
});

const summarySchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  openingBalanceTzs: z.number().int(),
  offeringsTotalTzs: z.number().int(),
  ledgerIncomeTzs: z.number().int(),
  ledgerExpenseTzs: z.number().int(),
  combinedBalanceTzs: z.number().int(),
});

const entriesListSchema = z.object({
  operativeYear: summarySchema.shape.operativeYear,
  entries: z.array(entrySchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export type CashbookSummary = z.infer<typeof summarySchema>;
export type CashbookEntry = z.infer<typeof entrySchema>;
export type CashbookEntryType = z.infer<typeof entryTypeSchema>;

export function entryCategoryCode(entry: CashbookEntry): string | null {
  return entry.entryType === 'INCOME' ? entry.incomeCategory : entry.expenseCategory;
}

export async function getCashbookSummary(): Promise<CashbookSummary> {
  const { data } = await apiClient.get('/v1/fellowship-cashbook/summary');
  return parseResponse(summarySchema, data);
}

export async function listCashbookEntries(params: {
  page?: number;
  pageSize?: number;
  entryType?: CashbookEntryType;
}): Promise<z.infer<typeof entriesListSchema>> {
  const { data } = await apiClient.get('/v1/fellowship-cashbook/entries/list', {
    params,
  });
  return parseResponse(entriesListSchema, data);
}

export async function setCashbookOpeningBalance(
  openingBalanceTzs: number,
): Promise<CashbookSummary> {
  const { data } = await apiClient.put('/v1/fellowship-cashbook/opening-balance', {
    openingBalanceTzs,
  });
  return parseResponse(summarySchema, data);
}

export async function createCashbookEntry(input: {
  entryType: CashbookEntryType;
  occurredOn: string;
  category: string;
  amountTzs: number;
  description?: string;
}): Promise<{ entry: CashbookEntry; summary: CashbookSummary }> {
  const { data } = await apiClient.post('/v1/fellowship-cashbook/entries/new', input);
  return parseResponse(
    z.object({ entry: entrySchema, summary: summarySchema }),
    data,
  );
}

export async function updateCashbookEntry(
  entryId: string,
  input: {
    occurredOn?: string;
    category?: string;
    amountTzs?: number;
    description?: string;
  },
): Promise<{ entry: CashbookEntry; summary: CashbookSummary }> {
  const { data } = await apiClient.patch(
    `/v1/fellowship-cashbook/entries/${encodeURIComponent(entryId)}`,
    input,
  );
  return parseResponse(
    z.object({ entry: entrySchema, summary: summarySchema }),
    data,
  );
}

export async function removeCashbookEntry(entryId: string): Promise<CashbookSummary> {
  const { data } = await apiClient.delete(
    `/v1/fellowship-cashbook/entries/${encodeURIComponent(entryId)}`,
  );
  return parseResponse(summarySchema, data);
}

export async function downloadCashbookFinancialExport(): Promise<{
  blob: Blob;
  filename: string;
}> {
  const response = await apiClient.get('/v1/fellowship-cashbook/export', {
    responseType: 'blob',
    timeout: 60_000,
  });
  const disposition = response.headers['content-disposition'] as string | undefined;
  const match = disposition?.match(/filename="([^"]+)"/);
  const filename = match?.[1] ?? 'ditscf-fellowship-financial.xlsx';
  return { blob: response.data as Blob, filename };
}