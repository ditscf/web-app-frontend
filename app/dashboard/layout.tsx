import { CurrentActorProvider } from '@/components/auth/current-actor-provider';
import { Sidebar } from '@/components/dashboard/sidebar';
import { RequireOnboardingComplete } from '@/components/onboarding/require-onboarding-complete';
import { RequireResidencyCaptured } from '@/components/onboarding/require-residency-captured';

import './member-dashboard.css';


export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <CurrentActorProvider>
      <RequireOnboardingComplete>
        <RequireResidencyCaptured>
          <Sidebar>
            {children}
          </Sidebar>
        </RequireResidencyCaptured>
      </RequireOnboardingComplete>
    </CurrentActorProvider>
  );
}
