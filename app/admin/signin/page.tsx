import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { OperatorSignInForm } from '@/components/admin/operator-sign-in-form';

export const metadata: Metadata = {
  title: 'Operator sign in | DITSCF',
};

export default function AdminSignInPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#e8eef5] p-4 sm:gap-6 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[1.4rem] border border-border bg-card shadow-[0_24px_80px_-24px_rgba(0,0,0,0.18)] md:grid-cols-[0.85fr_1.15fr]">
        <aside className="relative isolate flex min-h-28 flex-col justify-between overflow-hidden bg-[#091f36] p-5 text-white sm:p-7 md:min-h-[28rem] md:p-8">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_0%,#1a4d72_0%,transparent_55%),radial-gradient(ellipse_at_100%_100%,#e2a54d33_0%,transparent_50%)]"
          />
          <Image
            src="/brand/ditscf-logo-white.svg"
            alt=""
            width={160}
            height={64}
            className="relative z-10 h-9 w-auto object-contain"
            priority
          />
          <div className="relative z-10">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#ffda98] uppercase before:h-px before:w-5 before:bg-current">
              Super admin
            </p>
            <p className="text-xl font-semibold leading-tight tracking-tight md:text-3xl">
              Fellowship operations console
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/75">
              Separate from member sign-in. Passwordless code to your operator inbox only.
            </p>
          </div>
        </aside>
        <div className="flex min-w-0 items-center p-5 sm:p-8 lg:p-10">
          <OperatorSignInForm />
        </div>
      </div>
      <p className="text-center text-sm text-muted-foreground">
        Member?{' '}
        <Link href="/auth/signin" className="font-semibold text-accent hover:underline">
          Sign in to the dashboard
        </Link>
      </p>
    </div>
  );
}