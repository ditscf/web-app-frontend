import { eventPhotoUrls } from '@/lib/site-content';

/** First matching keyword wins. Extend as fellowship event names stabilize. */
const EVENT_CARD_PHOTO_RULES: readonly { keyword: string; photo: (typeof eventPhotoUrls)[number] }[] = [
  { keyword: 'mission', photo: '/images/gallery/outreach.webp' },
  { keyword: 'outreach', photo: '/images/gallery/outreach.webp' },
];

function normalizeEventName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getEventCardPhotoUrl(eventName: string, listIndex: number): string {
  const normalized = normalizeEventName(eventName);
  for (const rule of EVENT_CARD_PHOTO_RULES) {
    if (normalized.includes(normalizeEventName(rule.keyword))) {
      return rule.photo;
    }
  }
  const pool = eventPhotoUrls;
  return pool[((listIndex % pool.length) + pool.length) % pool.length];
}