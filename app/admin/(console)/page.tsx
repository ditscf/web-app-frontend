import type { Metadata } from 'next';
import { AdminOverview } from '@/components/admin/admin-overview';

export const metadata: Metadata = {
  title: 'Admin | DITSCF',
};

export default function AdminPage() {
  return <AdminOverview />;
}
