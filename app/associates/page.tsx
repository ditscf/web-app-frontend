import type { Metadata } from 'next';
import { AssociatesPublicPage } from '@/components/landing/associates-public-page';

export const metadata: Metadata = {
  title: 'Associates | DITSCF',
  description:
    'Former DITSCF members who stay in fellowship after graduation—supporting student welfare, mission, and community through the associate realm.',
};

export default function AssociatesPage() {
  return <AssociatesPublicPage />;
}