'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useCurrentActor } from '@/components/auth/current-actor-provider';
import {
  ASSOCIATES_DASHBOARD_HOME_PATH,
  DASHBOARD_HOME_PATH,
} from '@/constants/constant';
import { isActiveMember, isAssociateMember } from '@/lib/auth/access';

/** Keeps fellowship student features under `/dashboard` only. */
export function RequireActiveMemberRealm({ children }: { children: ReactNode }) {
  const router = useRouter();
  const actor = useCurrentActor();
  const blocked = isAssociateMember(actor);

  useEffect(() => {
    if (blocked) router.replace(ASSOCIATES_DASHBOARD_HOME_PATH);
  }, [blocked, router]);

  if (blocked) return null;
  return children;
}

/** Keeps associate features under `/associates/dashboard` only. */
export function RequireAssociateMemberRealm({ children }: { children: ReactNode }) {
  const router = useRouter();
  const actor = useCurrentActor();
  const blocked = isActiveMember(actor);

  useEffect(() => {
    if (blocked) router.replace(DASHBOARD_HOME_PATH);
  }, [blocked, router]);

  if (blocked) return null;
  return children;
}