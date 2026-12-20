import type { Metadata } from 'next';
import { YearEvents } from '@/components/events/year-events';

export const metadata: Metadata = {
  title: 'Year events | DITSCF',
};

export default async function YearEventsPage({
  params,
}: {
  params: Promise<{ yearId: string }>;
}) {
  const { yearId } = await params;
  return <YearEvents yearId={yearId} />;
}
