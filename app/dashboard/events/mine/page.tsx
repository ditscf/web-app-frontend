import type { Metadata } from 'next';
import { MyEvents } from '@/components/events/my-events';

export const metadata: Metadata = {
  title: 'My events | DITSCF',
};

export default function MyEventsPage() {
  return <MyEvents />;
}
