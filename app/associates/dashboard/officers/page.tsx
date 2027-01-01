import type { Metadata } from 'next';
import { AssociateOfficersOverview } from '@/components/associates/associate-officers-overview';

export const metadata: Metadata = {
  title: 'Associate leadership | DITSCF',
};

export default function AssociateOfficersPage() {
  return <AssociateOfficersOverview />;
}