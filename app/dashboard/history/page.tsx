import type { Metadata } from 'next';
import { YearHistory } from '@/components/events/year-history';

export const metadata: Metadata = {
  title: 'Fellowship years | DITSCF',
};

export default function HistoryPage() {
  return <YearHistory />;
}
