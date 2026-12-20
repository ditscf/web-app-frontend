import type { Metadata } from 'next';
import { AdminMembers } from '@/components/admin/admin-members';

export const metadata: Metadata = {
  title: 'Admin members | DITSCF',
};

export default function AdminMembersPage() {
  return <AdminMembers />;
}
