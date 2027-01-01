import type { AssociateOffice } from '@/lib/auth/access';
import type { PublicAssociateLeadership } from '@/lib/api/associates';

export const ASSOCIATE_EXECUTIVE_OFFICES: AssociateOffice[] = [
  'CHAIRMAN',
  'VICE_CHAIRMAN',
  'GENERAL_SECRETARY',
  'VICE_GENERAL_SECRETARY',
  'TREASURER',
  'VICE_TREASURER',
];

export const ASSOCIATE_BOARD_SIZE = 4;

/** Short role blurbs for the public associate leadership cards (mirrors student leadership tone). */
export function associateOfficeDescription(office: AssociateOffice): string {
  switch (office) {
    case 'CHAIRMAN':
      return 'Team direction, unity, and vision for the associates.';
    case 'VICE_CHAIRMAN':
      return 'Operations, coordination, and support to the chairman.';
    case 'GENERAL_SECRETARY':
      return 'Records, communication, and governance for alumni.';
    case 'VICE_GENERAL_SECRETARY':
      return 'Follow-up, documentation, and secretariat support.';
    case 'TREASURER':
      return 'Finance stewardship and accountability for associate giving.';
    case 'VICE_TREASURER':
      return 'Treasury support, reporting, and financial records.';
    case 'BOARD_MEMBER':
      return 'Governance and counsel alongside associate executives.';
    default:
      return 'Serving DIT alumni and friends of the fellowship.';
  }
}

export function associateOfficeLabel(
  office: PublicAssociateLeadership['executives'][number]['office'],
): string {
  switch (office) {
    case 'CHAIRMAN':
      return 'Associate Chairman';
    case 'VICE_CHAIRMAN':
      return 'Associate Vice Chairman';
    case 'GENERAL_SECRETARY':
      return 'Associate General Secretary';
    case 'VICE_GENERAL_SECRETARY':
      return 'Associate Vice General Secretary';
    case 'TREASURER':
      return 'Associate Treasurer';
    case 'VICE_TREASURER':
      return 'Associate Vice Treasurer';
    case 'BOARD_MEMBER':
      return 'Associate board member';
    case 'FELLOWSHIP_CHAIRMAN':
      return 'Fellowship Chairman (board)';
    default:
      return office;
  }
}