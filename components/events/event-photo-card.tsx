import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AuthenticatedCoverImage } from '@/components/media/authenticated-cover-image';
import type { EventSummary } from '@/lib/api/events';
import { EVENT_STATUS_LABELS } from '@/lib/auth/responsibility-labels';
import { getEventCardPhotoUrl } from '@/lib/event-card-photo';
const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export function EventPhotoCard({
  event,
  index,
  nextDate,
  eventsBasePath = '/dashboard/events',
}: {
  event: EventSummary;
  index: number;
  nextDate?: string;
  eventsBasePath?: string;
}) {
  const fallbackSrc = getEventCardPhotoUrl(event.name, index);
  return (
    <Link href={`${eventsBasePath}/${event.id}`} className="group relative isolate flex h-full min-h-52 flex-col justify-end overflow-hidden rounded-[12px] bg-[#091f36] p-5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      {event.coverStorageKey ? (
        <AuthenticatedCoverImage
          storageKey={event.coverStorageKey}
          fallbackSrc={fallbackSrc}
          alt=""
          fill
          sizes="(min-width: 1280px) 28vw, (min-width: 640px) 45vw, 100vw"
          className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- local static asset
        <img
          src={fallbackSrc}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
        />
      )}
      <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#071725]/95 via-[#071725]/75 to-[#071725]/10" />
      <span className="mb-2 self-start rounded-full bg-[#091f36]/90 px-2.5 py-1 text-xs font-semibold">
        {event.status === 'ARCHIVED' ? 'Archived' : EVENT_STATUS_LABELS[event.status]}
      </span>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-bold wrap-anywhere">{event.name}</h3>
          {nextDate && <time dateTime={nextDate} className="mt-1 block text-sm">{dateLabel.format(new Date(nextDate))}</time>}
          {event.venue && <p className="mt-1 text-sm text-white/95">{event.venue}</p>}
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--member-gold) text-[#091f36]">
          <ArrowRight className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
