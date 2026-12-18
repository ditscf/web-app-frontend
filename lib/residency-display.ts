import { campusBlockLabels, type CampusBlock } from '@/lib/onboarding-options';
import type { Profile } from '@/lib/api/profile';

/** Short label for member directory rows (block/location reserved for member detail later). */
export function formatMemberDirectoryResidency(
  profile: Pick<Profile, 'residencyType'>,
): string {
  if (profile.residencyType === 'IN_CAMPUS') return 'On campus';
  if (profile.residencyType === 'OFF_CAMPUS') return 'Off campus';
  return 'Not recorded yet';
}

export function formatProfileResidency(profile: Pick<
  Profile,
  'residencyType' | 'campusBlock' | 'offCampusLocation'
>): string {
  if (profile.residencyType === 'IN_CAMPUS' && profile.campusBlock) {
    return `On campus — ${campusBlockLabels[profile.campusBlock as CampusBlock]}`;
  }
  if (profile.residencyType === 'OFF_CAMPUS' && profile.offCampusLocation) {
    return `Off campus — ${profile.offCampusLocation}`;
  }
  return 'Not recorded yet';
}