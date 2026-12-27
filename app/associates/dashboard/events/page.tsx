import type { Metadata } from 'next';
import { EventsOverview } from '@/components/events/events-overview';

export const metadata: Metadata = {
  title: 'Events | DITSCF Associates',
};

export default function AssociateEventsPage() {
  return <EventsOverview eventsBasePath="/associates/dashboard/events" />;
}