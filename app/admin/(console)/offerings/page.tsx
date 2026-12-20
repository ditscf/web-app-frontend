import type { Metadata } from 'next';
import { AdminOfferings } from '@/components/admin/admin-offerings';

export const metadata: Metadata = {
  title: 'Admin offerings | DITSCF',
};

export default function AdminOfferingsPage() {
  return <AdminOfferings />;
}
