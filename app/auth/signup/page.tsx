import type { Metadata } from 'next';
import { SignUpForm } from '@/components/auth/sign-up-form';

import './signup.css';

export const metadata: Metadata = {
  title: 'Create account | DITSCF',
};

export default function SignUpPage() {
  return (
    <div className="signup-theme w-full">
      <SignUpForm />
    </div>
  );
}
