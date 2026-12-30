import type { ActorProfile, FellowshipOffice } from '@/lib/api/auth';
import {
  ASSOCIATES_DASHBOARD_HOME_PATH,
  ASSOCIATES_ONBOARDING_PATH,
  DASHBOARD_HOME_PATH,
  ONBOARDING_PATH,
} from '@/constants/constant';

export type AssociateOffice =
  | 'CHAIRMAN'
  | 'VICE_CHAIRMAN'
  | 'GENERAL_SECRETARY'
  | 'VICE_GENERAL_SECRETARY'
  | 'TREASURER'
  | 'VICE_TREASURER'
  | 'BOARD_MEMBER';

export type AssociateApprovalStep = Extract<
  AssociateOffice,
  'GENERAL_SECRETARY' | 'VICE_GENERAL_SECRETARY'
>;

export function isAssociateMember(actor: ActorProfile): boolean {
  return actor.membershipStatus === 'ASSOCIATE';
}

export function isActiveMember(actor: ActorProfile): boolean {
  return actor.membershipStatus === 'ACTIVE';
}

export function resolveOnboardingPath(actor: ActorProfile): string {
  return isAssociateMember(actor) ? ASSOCIATES_ONBOARDING_PATH : ONBOARDING_PATH;
}

// These rules only decide what the UI shows. The API decides every action, so each rule names
// the backend policy action it mirrors and must stay in step with it. `/auth/me` only reports
// offices and ministry leadership for the operative year, so the rules do not repeat that check.

export type ApprovalStep = Extract<FellowshipOffice, 'GENERAL_SECRETARY' | 'VICE_GENERAL_SECRETARY'>;

export function isOnboardingRequired(actor: ActorProfile): boolean {
  return !actor.onboardingCompleted;
}

/** Where to send a member after Auth.js and the API session are both valid. */
export function resolvePostAuthPath(actor: ActorProfile): string {
  if (isOnboardingRequired(actor)) {
    return resolveOnboardingPath(actor);
  }
  return isAssociateMember(actor)
    ? ASSOCIATES_DASHBOARD_HOME_PATH
    : DASHBOARD_HOME_PATH;
}

export function getAssociateApprovalStep(actor: ActorProfile): AssociateApprovalStep | null {
  if (!actor.operativeYear) return null;
  const { associateOffices } = actor.responsibilities;
  if (associateOffices.includes('GENERAL_SECRETARY')) return 'GENERAL_SECRETARY';
  if (associateOffices.includes('VICE_GENERAL_SECRETARY')) return 'VICE_GENERAL_SECRETARY';
  return null;
}

export function canReviewAssociateApplications(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && getAssociateApprovalStep(actor) !== null;
}

export function canViewAssociateDirectory(actor: ActorProfile): boolean {
  if (!actor.onboardingCompleted || actor.operativeYear === null) return false;
  const officerOffices: AssociateOffice[] = [
    'CHAIRMAN',
    'VICE_CHAIRMAN',
    'GENERAL_SECRETARY',
    'VICE_GENERAL_SECRETARY',
    'TREASURER',
    'VICE_TREASURER',
  ];
  return actor.responsibilities.associateOffices.some((office) =>
    officerOffices.includes(office),
  );
}

export function canAppointAssociateOfficers(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    actor.responsibilities.associateOffices.includes('CHAIRMAN')
  );
}

export function isResidencyRequired(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    !isAssociateMember(actor) &&
    !actor.residencyCaptured
  );
}

/**
 * Mirrors `member.approve` (GS or VGS). `/auth/me` only returns offices for an OPEN or CLOSED
 * operative year, which are the year states that allow approval.
 */
export function getApprovalStep(actor: ActorProfile): ApprovalStep | null {
  if (!actor.operativeYear) return null;

  const { offices } = actor.responsibilities;
  if (offices.includes('GENERAL_SECRETARY')) return 'GENERAL_SECRETARY';
  if (offices.includes('VICE_GENERAL_SECRETARY')) return 'VICE_GENERAL_SECRETARY';
  return null;
}

/** Mirrors `member.reviewApplications`, plus the API's onboarding requirement on that route. */
export function canReviewApplications(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && getApprovalStep(actor) !== null;
}

/** Mirrors `member.registerAssisted`: the General Secretary, while the year is OPEN. */
export function canRegisterAssisted(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    actor.responsibilities.offices.includes('GENERAL_SECRETARY')
  );
}

/** Mirrors `member.viewOwn` and `member.editOwnProfile`, plus the API's onboarding requirement. */
export function canManageOwnProfile(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    (actor.membershipStatus === 'ACTIVE' || actor.membershipStatus === 'ASSOCIATE')
  );
}

/** Mirrors `talent.manageMembership`: Chairman or GS while the year is OPEN. */
export function canManageTalentMembers(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.residencyCaptured &&
    isYearOpen(actor) &&
    (actor.responsibilities.offices.includes('CHAIRMAN') ||
      actor.responsibilities.offices.includes('GENERAL_SECRETARY'))
  );
}

/** Mirrors `talent.viewMembership` for top officers. */
export function canViewTalentMembers(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.residencyCaptured &&
    actor.operativeYear !== null &&
    (actor.responsibilities.offices.includes('CHAIRMAN') ||
      actor.responsibilities.offices.includes('VICE_CHAIRMAN') ||
      actor.responsibilities.offices.includes('GENERAL_SECRETARY') ||
      actor.responsibilities.offices.includes('VICE_GENERAL_SECRETARY'))
  );
}

/** The leader list has no policy action: the API lets any onboarded member read it. */
export function canViewMinistryLeaders(actor: ActorProfile): boolean {
  return actor.onboardingCompleted;
}

/** Mirrors `ministry.appointLeader`: the Chairman, while the year is OPEN. */
export function canAppointMinistryLeaders(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && isYearOpen(actor) && isChairman(actor);
}

/** Mirrors `ministry.manageMembership`: the Chairman in any ministry, or that ministry's leader, while the year is OPEN. */
export function canManageMinistryMembers(actor: ActorProfile, ministryId: string): boolean {
  return actor.onboardingCompleted && isYearOpen(actor) && (isChairman(actor) || leadsMinistry(actor, ministryId));
}

/**
 * Mirrors `ministry.viewMembership` for the Chairman (any ministry) and that ministry's leader, while the
 * year is OPEN or CLOSED. Ordinary members are covered by `canViewMinistryMembers` using `GET /ministries/mine`.
 */
export function canOverseeMinistryMembers(actor: ActorProfile, ministryId: string): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    (isChairman(actor) || leadsMinistry(actor, ministryId))
  );
}

/**
 * Mirrors `ministry.viewMembership` for a link on the ministries page: oversee, or a ministry returned by
 * `GET /ministries/mine`, while there is an operative year.
 */
export function canViewMinistryMembers(
  actor: ActorProfile,
  ministryId: string,
  ownMinistryIds: ReadonlySet<string>,
): boolean {
  return canOverseeMinistryMembers(actor, ministryId) || (actor.operativeYear !== null && ownMinistryIds.has(ministryId));
}

/** Mirrors `member.lookup`: the Chairman, GS, VGS, or a Ministry Leader, while the year is OPEN or CLOSED. */
export function canLookupMember(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    (isChairman(actor) ||
      actor.responsibilities.offices.includes('GENERAL_SECRETARY') ||
      actor.responsibilities.offices.includes('VICE_GENERAL_SECRETARY') ||
      leadsAMinistry(actor))
  );
}

/** Mirrors `member.viewDirectory`: Chairman, Vice Chairman, GS, or VGS, while the year is OPEN or CLOSED. */
export function canViewMemberDirectory(actor: ActorProfile): boolean {
  if (!actor.onboardingCompleted || actor.operativeYear === null) return false;
  const { offices } = actor.responsibilities;
  return (
    isChairman(actor) ||
    offices.includes('VICE_CHAIRMAN') ||
    offices.includes('GENERAL_SECRETARY') ||
    offices.includes('VICE_GENERAL_SECRETARY')
  );
}

/** Mirrors `offering.view`: five top officers while the year is OPEN or CLOSED. */
export function canViewOfferings(actor: ActorProfile): boolean {
  if (!actor.onboardingCompleted || actor.operativeYear === null) return false;
  const { offices } = actor.responsibilities;
  return (
    isChairman(actor) ||
    offices.includes('VICE_CHAIRMAN') ||
    offices.includes('GENERAL_SECRETARY') ||
    offices.includes('VICE_GENERAL_SECRETARY') ||
    offices.includes('TREASURER')
  );
}

/** Mirrors `fellowshipAttendance.view` while the year is operative. */
export function canViewFellowshipAttendance(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && actor.residencyCaptured && actor.operativeYear !== null;
}

/** GS or VGS while OPEN; Chairman may correct while CLOSED via API policy. */
export function canManageFellowshipAttendance(actor: ActorProfile): boolean {
  if (!actor.onboardingCompleted || !actor.residencyCaptured || !actor.operativeYear) {
    return false;
  }
  const { offices } = actor.responsibilities;
  if (isYearOpen(actor)) {
    return (
      offices.includes('GENERAL_SECRETARY') ||
      offices.includes('VICE_GENERAL_SECRETARY')
    );
  }
  if (actor.operativeYear.status === 'CLOSED') {
    return offices.includes('CHAIRMAN');
  }
  return false;
}

/** Mirrors `offering.manage`: Treasurer while the year is OPEN. */
export function canManageOfferings(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    actor.responsibilities.offices.includes('TREASURER')
  );
}

/** Chairman correcting offerings while the year is CLOSED (`fellowshipYear.correctClosed`). */
export function canCorrectClosedYearOfferings(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear?.status === 'CLOSED' &&
    isChairman(actor)
  );
}

/** Mirrors `fellowshipCashbook.view` (same officers as offerings). */
export function canViewFellowshipCashbook(actor: ActorProfile): boolean {
  return canViewOfferings(actor);
}

/** Mirrors `fellowshipCashbook.manage` (Treasurer, year OPEN). */
export function canManageFellowshipCashbook(actor: ActorProfile): boolean {
  return canManageOfferings(actor);
}

/** Chairman correcting cashbook while CLOSED. */
export function canCorrectClosedYearCashbook(actor: ActorProfile): boolean {
  return canCorrectClosedYearOfferings(actor);
}

/** GS or Chairman may open the year-closure page while there is an operative year. */
export function canViewYearClosure(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    (isChairman(actor) ||
      actor.responsibilities.offices.includes('GENERAL_SECRETARY'))
  );
}

/** Mirrors `fellowshipYear.requestClosure`. */
export function canRequestYearClosure(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    actor.responsibilities.offices.includes('GENERAL_SECRETARY')
  );
}

/** Mirrors `fellowshipYear.confirmClosure`. */
export function canConfirmYearClosure(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && isYearOpen(actor) && isChairman(actor);
}

/** Mirrors `fellowshipYear.archive`. */
export function canArchiveYear(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear?.status === 'CLOSED' &&
    isChairman(actor)
  );
}

/** Mirrors `graduation.appointChairman`. */
export function canAppointGraduationChairman(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && isYearOpen(actor) && isChairman(actor);
}

/** Graduation Chairman from `/auth/me`. */
export function canDecideGraduation(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    actor.responsibilities.isGraduationChairman
  );
}

/**
 * Graduation page: Chairman (appoint), Graduation Chairman (queue), or any onboarded
 * member with an operative year (apply / own status via `/graduation/me`).
 */
export function canViewGraduation(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && actor.operativeYear !== null;
}

/** Event list has no policy action: any onboarded member may read the operative-year list. */
export function canViewEvents(actor: ActorProfile): boolean {
  return actor.onboardingCompleted;
}

/** Mirrors `event.create` and `event.appointCommittee`. */
export function canCreateEvents(actor: ActorProfile): boolean {
  return actor.onboardingCompleted && isYearOpen(actor) && isChairman(actor);
}

export function canAppointEventCommittee(actor: ActorProfile): boolean {
  return canCreateEvents(actor);
}

/** Mirrors `event.manageOperations` for a specific event. */
export function canOperateEvent(actor: ActorProfile, eventId: string): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    holdsEventRole(actor, eventId, 'EVENT_CHAIRMAN')
  );
}

/** Mirrors `event.join`: Active onboarded member, year OPEN (event ACTIVE checked in UI). */
export function canJoinEvents(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    (actor.membershipStatus === 'ACTIVE' || actor.membershipStatus === 'ASSOCIATE')
  );
}

/** Mirrors `event.close`. */
export function canCloseEvent(actor: ActorProfile, eventId: string): boolean {
  return canOperateEvent(actor, eventId);
}

/** Mirrors `event.viewParticipants` for a specific event. */
export function canViewEventParticipantRoster(actor: ActorProfile, eventId: string): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    (isChairman(actor) ||
      actor.responsibilities.offices.includes('VICE_CHAIRMAN') ||
      holdsEventRole(actor, eventId, 'EVENT_CHAIRMAN') ||
      holdsEventRole(actor, eventId, 'EVENT_SECRETARY') ||
      holdsEventRole(actor, eventId, 'EVENT_TREASURER'))
  );
}

/** Mirrors `event.manageUpdates` for a specific event. */
export function canManageEventUpdates(actor: ActorProfile, eventId: string): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    (holdsEventRole(actor, eventId, 'EVENT_CHAIRMAN') ||
      holdsEventRole(actor, eventId, 'EVENT_SECRETARY') ||
      holdsEventRole(actor, eventId, 'EVENT_TREASURER'))
  );
}

/** Mirrors `event.viewFinances` for a specific event (committee while year is operative). */
export function canViewEventFinances(actor: ActorProfile, eventId: string): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    (holdsEventRole(actor, eventId, 'EVENT_CHAIRMAN') ||
      holdsEventRole(actor, eventId, 'EVENT_TREASURER') ||
      holdsEventRole(actor, eventId, 'EVENT_SECRETARY'))
  );
}

/** Mirrors `event.manageFinances` for a specific event. */
export function canManageEventFinances(actor: ActorProfile, eventId: string): boolean {
  return (
    actor.onboardingCompleted &&
    isYearOpen(actor) &&
    holdsEventRole(actor, eventId, 'EVENT_TREASURER')
  );
}

/** Mirrors `event.correctClosed` and `event.archive`. */
export function canCorrectOrArchiveEvent(actor: ActorProfile): boolean {
  return (
    actor.onboardingCompleted &&
    actor.operativeYear !== null &&
    actor.responsibilities.offices.includes('VICE_CHAIRMAN')
  );
}

function isYearOpen(actor: ActorProfile): boolean {
  return actor.operativeYear?.status === 'OPEN';
}

function isChairman(actor: ActorProfile): boolean {
  return actor.responsibilities.offices.includes('CHAIRMAN');
}

function holdsEventRole(
  actor: ActorProfile,
  eventId: string,
  role: ActorProfile['responsibilities']['eventRoles'][number]['role'],
): boolean {
  return actor.responsibilities.eventRoles.some(
    (assignment) => assignment.event.id === eventId && assignment.role === role,
  );
}

function leadsMinistry(actor: ActorProfile, ministryId: string): boolean {
  return actor.responsibilities.ministryLeadership?.ministry.id === ministryId;
}

function leadsAMinistry(actor: ActorProfile): boolean {
  return actor.responsibilities.ministryLeadership !== null;
}

export function hasLeadershipResponsibilities(actor: ActorProfile): boolean {
  const { offices, ministryLeadership, eventRoles, isGraduationChairman } = actor.responsibilities;
  return offices.length > 0 || ministryLeadership !== null || eventRoles.length > 0 || isGraduationChairman;
}

export function hasAssociateLeadership(actor: ActorProfile): boolean {
  return actor.responsibilities.associateOffices.length > 0;
}
