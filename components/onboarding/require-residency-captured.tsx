'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import { RESIDENCY_PATH } from '@/constants/constant';
import { isResidencyRequired } from '@/lib/auth/access';

/** Redirects onboarded members who have not recorded residency yet. */
export function RequireResidencyCaptured({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const actor = useCurrentActor();
  const isRequired = isResidencyRequired(actor);

  useEffect(() => {
    if (isRequired && pathname !== RESIDENCY_PATH) {
      router.replace(RESIDENCY_PATH);
    }
  }, [isRequired, pathname, router]);

  if (isRequired && pathname !== RESIDENCY_PATH) return null;
  return children;
}