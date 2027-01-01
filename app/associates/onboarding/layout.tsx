import Image from 'next/image';
import { CurrentActorProvider } from '@/components/auth/current-actor-provider';
import { RequireAssociateMemberRealm } from '@/components/auth/require-membership-realm';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { ditscfLogoImage } from '@/lib/site-content';

export default function AssociateOnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <CurrentActorProvider>
        <RequireAssociateMemberRealm>
          <header className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
            <div className="flex items-center gap-3 font-bold">
              <Image
                src={ditscfLogoImage}
                alt=""
                className="h-10 w-auto bg-sidebar p-2 object-contain"
                priority
              />
              DITSCF Associates
            </div>
            <SignOutButton />
          </header>
          <main className="px-4 pt-2 pb-10 sm:px-8 sm:pt-5">{children}</main>
        </RequireAssociateMemberRealm>
      </CurrentActorProvider>
    </div>
  );
}