import { SERVER_URI } from '@/constants/constant';

export function coverImagePath(storageKey: string): string {
  return `${SERVER_URI}/v1/media/covers/${encodeURIComponent(storageKey)}`;
}