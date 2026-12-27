import { z } from 'zod';
import { apiClient, parseResponse } from '@/lib/api/client';
import { RegistrationRequest } from '@/interfaces/interface';

const selfRegistrationResultSchema = z.object({
  applicationId: z.string(),
  status: z.literal('PENDING'),
  submittedAt: z.string(),
});

const assistedRegistrationResultSchema = z.object({
  applicationId: z.string(),
  status: z.literal('APPROVED'),
  submittedAt: z.string(),
  fellowshipId: z.string(),
});

export type SelfRegistrationResult = z.infer<typeof selfRegistrationResultSchema>;
export type AssistedRegistrationResult = z.infer<typeof assistedRegistrationResultSchema>;

const pendingApplicationSchema = z.object({
  applicationId: z.string(),
  submittedAt: z.string(),
  submissionSource: z.enum(['SELF', 'GS_ASSISTED', 'ASSOCIATE_SELF']),
  applicant: z.object({
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    phone: z.string(),
    class: z.string(),
    course: z.string(),
    yearOfStudy: z.string(),
    dateOfBirth: z.string(),
  }),
});

export const pendingApplicationsSchema = z.object({
  applications: z.array(pendingApplicationSchema),
});

export const approvalResultSchema = z.object({
  applicationId: z.string(),
  status: z.literal('APPROVED'),
  fellowshipId: z.string(),
});

export type PendingApplication = z.infer<typeof pendingApplicationSchema>;
export type ApprovalResult = z.infer<typeof approvalResultSchema>;

function toRegistrationBody(request: RegistrationRequest) {
  const { studyClass, ...profile } = request;
  return { ...profile, class: studyClass };
}

export async function registerApplication(
  request: RegistrationRequest,
): Promise<SelfRegistrationResult> {
  const { data } = await apiClient.post('/v1/applications/new', toRegistrationBody(request));
  return parseResponse(selfRegistrationResultSchema, data);
}

export async function registerAssociateApplication(
  request: RegistrationRequest,
): Promise<SelfRegistrationResult> {
  const { data } = await apiClient.post('/v1/applications/associate', toRegistrationBody(request));
  return parseResponse(selfRegistrationResultSchema, data);
}

/** GS only, year OPEN. Creates the member immediately and sends the activation email. */
export async function registerAssistedApplication(
  request: RegistrationRequest,
): Promise<AssistedRegistrationResult> {
  const { data } = await apiClient.post('/v1/applications/assisted', toRegistrationBody(request));
  return parseResponse(assistedRegistrationResultSchema, data);
}

export const PENDING_APPLICATIONS_LIMIT = 100;

/** Self-service pending registrations only. Oldest first; at most `PENDING_APPLICATIONS_LIMIT`. */
export async function listPendingApplications(): Promise<PendingApplication[]> {
  const { data } = await apiClient.get('/v1/applications/list');
  return parseResponse(pendingApplicationsSchema, data).applications;
}

/** Approves a self-service registration. Creates the member and sends the activation email. */
export async function approveApplication(applicationId: string): Promise<ApprovalResult> {
  const { data } = await apiClient.post(
    `/v1/applications/${encodeURIComponent(applicationId)}/approval`,
  );
  return parseResponse(approvalResultSchema, data);
}