'use client';

import { ArrowLeft, ArrowRight, Shield } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'sonner';
import { AuthCard } from '@/components/auth/auth-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  requestOperatorLoginCode,
  verifyOperatorLoginCode,
} from '@/lib/api/operator';
import { cn } from '@/lib/utils';
import {
  LOGIN_CODE_LENGTH,
  loginCodeSchema,
  loginEmailSchema,
} from '@/lib/validation';

const CODE_INPUT_ID = 'operator-verification-code';
const OTP_SLOT_CLASS =
  'size-10 rounded-[0.55rem] border border-input bg-muted/40 text-lg font-semibold tabular-nums sm:size-11 data-[active=true]:border-ring data-[active=true]:ring-2 data-[active=true]:ring-ring/30 aria-invalid:border-destructive';
const submitClass =
  'w-full rounded-[0.7rem] bg-[#104366] text-white normal-case tracking-normal transition-colors hover:bg-[#e2a54d] hover:text-[#091f36]';

type SignInStep = 'email' | 'code';

export function OperatorSignInForm() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<SignInStep>('email');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isRequestingCode, setIsRequestingCode] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const canVerify = loginCodeSchema.safeParse(code).success && !isSigningIn;

  useEffect(() => {
    if (step === 'code') {
      document.getElementById(CODE_INPUT_ID)?.focus();
    }
  }, [step]);

  function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value);
    if (emailError) setEmailError(null);
  }

  function handleCodeChange(value: string) {
    setCode(value);
    if (codeError) setCodeError(null);
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isRequestingCode) return;

    const parsedEmail = loginEmailSchema.safeParse(email);
    if (!parsedEmail.success) {
      setEmailError(
        parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address.',
      );
      return;
    }

    setIsRequestingCode(true);
    try {
      const message = await requestOperatorLoginCode(parsedEmail.data);
      setEmail(parsedEmail.data);
      setCode('');
      setCodeError(null);
      setStep('code');
      toast.success(message);
    } catch (error) {
      if (toApiError(error).kind === 'validation') {
        setEmailError(getUserFacingMessage(error));
      } else {
        toast.error("We couldn't send your code", {
          description: getUserFacingMessage(error),
        });
      }
    } finally {
      setIsRequestingCode(false);
    }
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canVerify) return;

    setIsSigningIn(true);
    setCodeError(null);
    try {
      await verifyOperatorLoginCode(email, code);
      toast.success('Signed in');
      router.replace('/admin');
    } catch (error) {
      const apiError = toApiError(error);
      const message = getUserFacingMessage(error);
      if (apiError.kind === 'unauthenticated') {
        setCodeError(message);
      } else {
        toast.error("We couldn't verify that code", { description: message });
      }
      setIsSigningIn(false);
    }
  }

  async function handleResendCode() {
    if (isRequestingCode) return;

    setIsRequestingCode(true);
    setCode('');
    setCodeError(null);
    try {
      await requestOperatorLoginCode(email);
      toast.info('A new code is on its way', {
        description: `Check ${email} for a fresh ${LOGIN_CODE_LENGTH}-digit code.`,
      });
    } catch (error) {
      toast.error("We couldn't send a new code", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsRequestingCode(false);
      document.getElementById(CODE_INPUT_ID)?.focus();
    }
  }

  function handleChangeEmail() {
    setCode('');
    setCodeError(null);
    setStep('email');
  }

  return (
    <motion.div
      key={step}
      className="w-full min-w-0"
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {step === 'email' ? (
        <AuthCard
          className="border-0 p-0 shadow-none sm:p-0"
          eyebrow="Operator sign-in · Step 1 of 2"
          title="Operator access"
          description="Enter the operator email registered for this fellowship console."
        >
          <form noValidate onSubmit={handleEmailSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="operator-email">Operator email</Label>
              <Input
                id="operator-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username"
                placeholder="operator@example.com"
                autoFocus
                value={email}
                onChange={handleEmailChange}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'operator-email-error' : undefined}
                className={cn(
                  'h-12 rounded-[0.7rem] border-input bg-muted/30 px-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25',
                  emailError && 'border-destructive focus:border-destructive',
                )}
              />
              {emailError ? (
                <p
                  id="operator-email-error"
                  role="alert"
                  className="text-sm font-semibold text-destructive"
                >
                  {emailError}
                </p>
              ) : null}
            </div>
            <Button
              type="submit"
              size="lg"
              className={submitClass}
              disabled={isRequestingCode}
            >
              {isRequestingCode ? 'Sending code…' : 'Send sign-in code'}{' '}
              <ArrowRight size={18} aria-hidden />
            </Button>
          </form>
          <p className="mt-6 flex items-start gap-2 rounded-xl border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
            <Shield size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            This path does not use member accounts. Fellowship officers still sign in
            through the member page.
          </p>
        </AuthCard>
      ) : (
        <AuthCard
          className="border-0 p-0 shadow-none sm:p-0"
          eyebrow="Operator sign-in · Step 2 of 2"
          title="Check your inbox"
          description={
            <>
              If{' '}
              <strong className="wrap-anywhere font-semibold text-foreground">
                {email}
              </strong>{' '}
              is registered as an operator, you’ll receive a 6-digit code. Enter it
              below to open the console.
            </>
          }
        >
          <form onSubmit={handleCodeSubmit} className="space-y-5">
            <div className="space-y-3">
              <Label htmlFor={CODE_INPUT_ID} className="block text-center">
                Verification code
              </Label>
              <InputOTP
                id={CODE_INPUT_ID}
                maxLength={LOGIN_CODE_LENGTH}
                value={code}
                onChange={handleCodeChange}
                inputMode="numeric"
                autoComplete="one-time-code"
                containerClassName="justify-center"
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? 'operator-code-error' : undefined}
              >
                <InputOTPGroup className="gap-2 sm:gap-2.5">
                  {Array.from({ length: LOGIN_CODE_LENGTH }, (_, index) => (
                    <InputOTPSlot key={index} index={index} className={OTP_SLOT_CLASS} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {codeError ? (
                <p
                  id="operator-code-error"
                  role="alert"
                  className="text-center text-sm font-semibold text-destructive"
                >
                  {codeError}
                </p>
              ) : null}
            </div>
            <Button
              type="submit"
              size="lg"
              className={submitClass}
              disabled={!canVerify}
            >
              {isSigningIn ? 'Signing in…' : 'Verify and sign in'}{' '}
              <ArrowRight size={18} aria-hidden />
            </Button>
          </form>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs sm:text-sm">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto shrink-0 px-0 normal-case tracking-normal text-muted-foreground hover:text-foreground"
              onClick={handleChangeEmail}
            >
              <ArrowLeft size={16} aria-hidden />
              Use a different email
            </Button>
            <p className="shrink-0 text-muted-foreground">
              Didn&apos;t get it?{' '}
              <button
                type="button"
                onClick={() => void handleResendCode()}
                disabled={isRequestingCode || isSigningIn}
                className="font-bold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                Resend code
              </button>
            </p>
          </div>
        </AuthCard>
      )}
    </motion.div>
  );
}