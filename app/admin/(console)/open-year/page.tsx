import type { Metadata } from 'next';
import { OpenYearPanel } from '@/components/admin/open-year-panel';

export const metadata: Metadata = {
  title: 'Open year | DITSCF',
};

export default function AdminOpenYearPage() {
  return <OpenYearPanel />;
}
