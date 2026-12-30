import type { Metadata } from 'next';
import { AssociatesPublicPage } from '@/components/landing/associates-public-page';

export const metadata: Metadata = {
  title: 'Associates | DITSCF',
  description:
    'Alumni and friends of DIT Students Christian Fellowship — leadership, sign-in, and registration for the associate realm.',
};

export default function AssociatesPage() {
  return <AssociatesPublicPage />;
}