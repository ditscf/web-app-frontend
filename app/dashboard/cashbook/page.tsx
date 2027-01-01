import type { Metadata } from 'next';
import { CashbookPage } from '@/components/fellowship-cashbook/cashbook-page';

export const metadata: Metadata = {
  title: 'Cashbook | DITSCF',
};

export default function CashbookRoute() {
  return <CashbookPage />;
}