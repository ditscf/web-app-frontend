import type { AssociateLeaderImages } from '@/components/landing/associate-leadership';
import ac from '@/public/associates/AC.webp';
import avc from '@/public/associates/AVC.webp';
import ags from '@/public/associates/AGS.webp';
import avt from '@/public/associates/AVT.webp';

/**
 * Portraits under `public/associates/`. Naming: `A` + office code
 * (AC, AVC, AGS, AVGS, AT, AVT). Export as `.webp` like `public/images/leadership/`.
 */
export const associatePublicLeaderImages: AssociateLeaderImages = {
  CHAIRMAN: ac,
  VICE_CHAIRMAN: avc,
  GENERAL_SECRETARY: ags,
  // VICE_GENERAL_SECRETARY: avgs,
  // TREASURER: at,
  VICE_TREASURER: avt,
};