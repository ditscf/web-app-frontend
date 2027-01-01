import type { Metadata } from 'next';
import { EventDetail } from '@/components/events/event-detail';

export const metadata: Metadata = {
  title: 'Event | DITSCF Associates',
};

export default async function AssociateEventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  return (
    <EventDetail eventId={eventId} eventsBasePath="/associates/dashboard/events" />
  );
}