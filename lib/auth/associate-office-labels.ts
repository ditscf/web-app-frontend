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