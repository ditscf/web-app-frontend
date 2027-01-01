'use client';

import { ArrowRight, ClipboardCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useCurrentActor, useRefreshCurrentActor } from '@/components/auth/current-actor-provider';
import { Button } from '@/components/ui/button';
import { ASSOCIATES_DASHBOARD_HOME_PATH } from '@/constants/constant';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import { completeAssociateOnboarding } from '@/lib/api/onboarding';
import { isAssociateMember, isOnboardingRequired } from '@/lib/auth/access';

export function AssociateOnboardingForm() {
  const router = useRouter();
  const actor = useCurrentActor();
  const refreshActor = useRefreshCurrentActor();
  const isRequired = isOnboardingRequired(actor);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAssociateMember(actor)) return;
    if (!isRequired) router.replace(ASSOCIATES_DASHBOARD_HOME_PATH);
  }, [actor, isRequired, router]);

  async function handleFinish() {
    setIsSubmitting(true);
    try {
      await completeAssociateOnboarding();
      await refreshActor();
      toast.success('Welcome to the associates area.');
      router.replace(ASSOCIATES_DASHBOARD_HOME_PATH);
    } catch (error) {
      toast.error(getUserFacingMessage(error));
      const apiError = toApiError(error);
      if (apiError.kind === 'conflict') router.replace(ASSOCIATES_DASHBOARD_HOME_PATH);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isRequired) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-center gap-3 text-accent">
        <ClipboardCheck aria-hidden />
        <h1 className="text-2xl font-bold text-foreground">Finish setup</h1>
      </div>
      <p className="text-muted-foreground">
        Confirm once to open the associates dashboard. Residency and ministry details are not
        collected here for now.
      </p>
      <Button type="button" disabled={isSubmitting} className="gap-2" onClick={handleFinish}>
        {isSubmitting ? 'Saving…' : 'Continue to dashboard'}
        <ArrowRight size={18} aria-hidden />
      </Button>
    </div>
  );
}