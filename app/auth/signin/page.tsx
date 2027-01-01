import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthEntry } from '@/components/auth/auth-entry';

export const metadata: Metadata = {
  title: 'Sign in | DITSCF',
};

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <AuthEntry />
    </Suspense>
  );
}
