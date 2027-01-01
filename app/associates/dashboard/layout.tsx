import { CurrentActorProvider } from '@/components/auth/current-actor-provider';
import { RequireAssociateMemberRealm } from '@/components/auth/require-membership-realm';
import { AssociateSidebar } from '@/components/associates/associate-sidebar';
import { RequireOnboardingComplete } from '@/components/onboarding/require-onboarding-complete';
import '../../dashboard/member-dashboard.css';

export default function AssociatesDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <CurrentActorProvider>
      <RequireAssociateMemberRealm>
        <RequireOnboardingComplete>
          <AssociateSidebar>{children}</AssociateSidebar>
        </RequireOnboardingComplete>
      </RequireAssociateMemberRealm>
    </CurrentActorProvider>
  );
}