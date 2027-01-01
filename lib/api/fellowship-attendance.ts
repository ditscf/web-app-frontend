import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';

const yearStatusSchema = z.enum(['OPEN', 'CLOSED']);

const serviceTypeSchema = z.enum(['SUNDAY_FELLOWSHIP', 'DAILY_PRAYER']);

const sessionSchema = z.object({
  id: z.string(),
  serviceType: serviceTypeSchema,
  heldOn: z.string(),
  name: z.string().nullable(),
  menCount: z.number().int(),
  womenCount: z.number().int(),
  attendeeCount: z.number().int(),
  updatedAt: z.string(),
});

const sessionsListSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  sessions: z.array(sessionSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

const seriesSchema = z.object({
  operativeYear: z.object({
    id: z.string(),
    label: z.string(),
    status: yearStatusSchema,
  }),
  points: z.array(
    z.object({
      heldOn: z.string(),
      menCount: z.number().int(),
      womenCount: z.number().int(),
      attendeeCount: z.number().int(),
    }),
  ),
});

export type FellowshipAttendanceSession = z.infer<typeof sessionSchema>;
export type FellowshipAttendanceList = z.infer<typeof sessionsListSchema>;
export type FellowshipAttendanceSeries = z.infer<typeof seriesSchema>;
export type FellowshipAttendanceSeriesPoint = FellowshipAttendanceSeries['points'][number];

export interface ListFellowshipSessionsParams {
  page?: number;
  pageSize?: number;
}

export async function listFellowshipSessions(
  params: ListFellowshipSessionsParams = {},
): Promise<FellowshipAttendanceList> {
  const { data } = await apiClient.get('/v1/fellowship-attendance/sessions/list', {
    params,
  });
  return parseResponse(sessionsListSchema, data);
}

export async function getFellowshipAttendanceSeries(): Promise<FellowshipAttendanceSeries> {
  const { data } = await apiClient.get('/v1/fellowship-attendance/sessions/series');
  return parseResponse(seriesSchema, data);
}

export async function recordDailyFellowshipAttendance(input: {
  heldOn: string;
  menCount: number;
  womenCount: number;
}): Promise<FellowshipAttendanceSession> {
  const { data } = await apiClient.post('/v1/fellowship-attendance/sessions/record', input);
  return parseResponse(
    z.object({
      session: sessionSchema,
    }),
    data,
  ).session;
}

export async function updateFellowshipSession(
  sessionId: string,
  input: {
    heldOn?: string;
    menCount?: number;
    womenCount?: number;
    name?: string;
  },
): Promise<FellowshipAttendanceSession> {
  const { data } = await apiClient.patch(
    `/v1/fellowship-attendance/sessions/${encodeURIComponent(sessionId)}`,
    input,
  );
  return parseResponse(
    z.object({
      session: sessionSchema,
    }),
    data,
  ).session;
}

export async function removeFellowshipSession(sessionId: string): Promise<void> {
  await apiClient.delete(
    `/v1/fellowship-attendance/sessions/${encodeURIComponent(sessionId)}`,
  );
}