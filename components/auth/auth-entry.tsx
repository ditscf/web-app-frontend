'use client';

import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthModeTabs, type AuthEntryMode } from '@/components/auth/auth-mode-tabs';
import { SignInForm } from '@/components/auth/sign-in-form';
import { SignUpForm } from '@/components/auth/sign-up-form';

import '@/app/auth/signup-theme.css';

function resolveInitialMode(searchParams: URLSearchParams): AuthEntryMode {
  return searchParams.get('mode') === 'register' ? 'register' : 'sign-in';
}

function resolveInitialKind(
  searchParams: URLSearchParams,
): 'member' | 'associate' {
  return searchParams.get('kind') === 'associate' ? 'associate' : 'member';
}

export function AuthEntry() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthEntryMode>(() => resolveInitialMode(searchParams));
  const [registrationKind, setRegistrationKind] = useState<'member' | 'associate'>(() =>
    resolveInitialKind(searchParams),
  );

  useEffect(() => {
    setMode(resolveInitialMode(searchParams));
    setRegistrationKind(resolveInitialKind(searchParams));
  }, [searchParams]);

  if (mode === 'register') {
    return (
      <div className="w-full max-w-2xl">
        <AuthModeTabs mode={mode} onModeChange={setMode} />
        <div className="signup-theme w-full">
          <SignUpForm
            registrationKind={registrationKind}
            onRegistrationKindChange={setRegistrationKind}
            onSwitchToSignIn={() => setMode('sign-in')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="signin-shell grid w-full max-w-4xl overflow-hidden rounded-[1.4rem] border border-white/15 bg-card shadow-[0_24px_80px_-24px_rgba(0,0,0,0.5)] md:grid-cols-[0.85fr_1.15fr]">
      <aside className="relative isolate flex min-h-28 items-end overflow-hidden bg-[#102d46] p-5 text-white sm:p-7 md:min-h-[28rem] md:p-8">
        <Image
          src="/images/events/album-cover.webp"
          alt=""
          fill
          sizes="(min-width: 768px) 400px, 100vw"
          loading="eager"
          className="-z-20 object-cover object-[center_58%]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-t from-[#071b30] via-[#0b2843]/70 to-[#103550]/35"
        />
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#ffda98] uppercase before:h-px before:w-5 before:bg-current">
            DITSCF Fellowship
          </p>
          <p className="text-xl leading-tight font-semibold tracking-tight md:text-3xl">
            One Family For Gospel
          </p>
          <p className="mt-3 max-w-xs text-sm text-white/85">
            Students and DIT alumni associates use the same sign-in and registration.
          </p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col justify-center p-5 sm:p-8 lg:p-10">
        <AuthModeTabs mode={mode} onModeChange={setMode} />
        <SignInForm onSwitchToRegister={() => setMode('register')} />
      </div>
    </div>
  );
}