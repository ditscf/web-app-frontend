'use client';

import { useGreeting } from '@/hooks/use-greeting';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'sonner';
import { AuthCard } from '@/components/auth/auth-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { getCurrentActor, requestLoginCode, verifyLoginCode, type ActorProfile } from '@/lib/api/auth';
import { getUserFacingMessage, isApiError, toApiError } from '@/lib/api/errors';
import { resolvePostAuthPath } from '@/lib/auth/access';
import { toSessionUser } from '@/lib/auth/session-user';
import { cn } from '@/lib/utils';
import { LOGIN_CODE_LENGTH, loginCodeSchema, loginEmailSchema } from '@/lib/validation';

const CODE_INPUT_ID = 'verification-code';
const OTP_SLOT_CLASS =
  'size-8 rounded-[0.5rem] border border-input bg-muted/40 text-base font-semibold sm:size-10 data-[active=true]:border-ring data-[active=true]:ring-2 data-[active=true]:ring-ring/30 aria-invalid:border-destructive';
const submitClass = 'w-full rounded-[0.7rem] bg-[#104366] text-white normal-case tracking-normal transition-colors hover:bg-[#e2a54d] hover:text-[#091f36]';
const SESSION_NOT_KEPT_MESSAGE =
  "Your browser didn't keep the sign-in session. Allow cookies for this site and try again.";
const FRONTEND_SESSION_ERROR_MESSAGE = "We couldn't finish signing you in. Please try again.";
/** Matches backend default MIN_LOGIN_CODE_INTERVAL_SECONDS. */
const LOGIN_CODE_RESEND_COOLDOWN_SECONDS = 60;

type SignInStep = 'email' | 'code';

type SignInResult = { status: 'signed_in'; actor: ActorProfile } | { status: 'failed'; message: string };

async function completeSignIn(email: string, code: string): Promise<SignInResult> {
  try {
    await verifyLoginCode(email, code);
  } catch (error) {
    return { status: 'failed', message: getUserFacingMessage(error) };
  }

  let actor;
  try {
    actor = await getCurrentActor();
  } catch (error) {
    if (isApiError(error) && error.kind === 'unauthenticated') {
      return { status: 'failed', message: SESSION_NOT_KEPT_MESSAGE };
    }
    return { status: 'failed', message: getUserFacingMessage(error) };
  }

  try {
    const result = await signIn('credentials', { ...toSessionUser(actor), redirect: false });
    if (result.ok && !result.error) return { status: 'signed_in', actor };
    return { status: 'failed', message: FRONTEND_SESSION_ERROR_MESSAGE };
  } catch {
    return { status: 'failed', message: FRONTEND_SESSION_ERROR_MESSAGE };
  }
}

export function SignInForm({
  onSwitchToRegister,
}: {
  onSwitchToRegister?: () => void;
}) {
  const greeting = useGreeting();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<SignInStep>('email');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isRequestingCode, setIsRequestingCode] = useState(false);
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const canVerify = loginCodeSchema.safeParse(code).success && !isSigningIn;
  const isCodeRequestBlocked = isRequestingCode || resendCooldownSeconds > 0;

  useEffect(() => {
    let cancelled = false;

    async function resumeExistingSession(): Promise<void> {
      try {
        const actor = await getCurrentActor();
        if (cancelled) return;
        const result = await signIn('credentials', {
          ...toSessionUser(actor),
          redirect: false,
        });
        if (cancelled) return;
        if (result?.ok && !result.error) {
          router.replace(resolvePostAuthPath(actor));
          return;
        }
      } catch {
        // No API session, or network error — show the sign-in form.
      }
      if (!cancelled) setIsCheckingSession(false);
    }

    void resumeExistingSession();

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (step === 'code') document.getElementById(CODE_INPUT_ID)?.focus();
  }, [step]);

  useEffect(() => {
    if (resendCooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldownSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldownSeconds]);

  function beginResendCooldown() {
    setResendCooldownSeconds(LOGIN_CODE_RESEND_COOLDOWN_SECONDS);
  }

  function notifyLoginCodeRequestError(error: unknown, context: 'initial' | 'resend') {
    const apiError = toApiError(error);
    if (apiError.kind === 'validation') {
      setEmailError(getUserFacingMessage(error));
      return;
    }
    if (apiError.kind === 'rate_limited') {
      toast.error('Too many sign-in attempts', {
        description: getUserFacingMessage(error),
      });
      return;
    }
    toast.error(context === 'resend' ? "We couldn't send a new code" : "We couldn't send your code", {
      description: getUserFacingMessage(error),
    });
  }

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
    if (isCodeRequestBlocked) return;

    const parsedEmail = loginEmailSchema.safeParse(email);
    if (!parsedEmail.success) {
      setEmailError(parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address.');
      return;
    }

    setIsRequestingCode(true);
    try {
      await requestLoginCode(parsedEmail.data);
      setEmail(parsedEmail.data);
      setCode('');
      setCodeError(null);
      beginResendCooldown();
      setStep('code');
    } catch (error) {
      notifyLoginCodeRequestError(error, 'initial');
    } finally {
      setIsRequestingCode(false);
    }
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canVerify) return;

    setIsSigningIn(true);
    setCodeError(null);
    const result = await completeSignIn(email, code);
    if (result.status === 'failed') {
      setCodeError(result.message);
      setIsSigningIn(false);
      return;
    }

    toast.success('Signed in successfully');
    router.replace(resolvePostAuthPath(result.actor));
  }

  async function handleResendCode() {
    if (isCodeRequestBlocked) return;

    setIsRequestingCode(true);
    setCode('');
    setCodeError(null);
    try {
      await requestLoginCode(email);
      beginResendCooldown();
      toast.info('A new code is on its way', {
        description: `Check ${email} for a fresh ${LOGIN_CODE_LENGTH}-digit code.`,
      });
    } catch (error) {
      notifyLoginCodeRequestError(error, 'resend');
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

  if (isCheckingSession) {
    return (
      <p className="text-center text-sm text-muted-foreground" aria-live="polite">
        Checking your session…
      </p>
    );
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
          eyebrow="Sign in · Step 1 of 2"
          title={greeting}
          description="Enter your registered email to request a 6-digit sign-in code."
        >
          <form noValidate onSubmit={handleEmailSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                autoFocus
                value={email}
                onChange={handleEmailChange}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'email-error' : undefined}
                className={cn(
                  'h-12 rounded-[0.7rem] border-input bg-muted/30 px-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25',
                  emailError && 'border-destructive focus:border-destructive',
                )}
              />
              {emailError ? (
                <p id="email-error" role="alert" className="text-sm font-semibold text-destructive">
                  {emailError}
                </p>
              ) : null}
            </div>
            <Button type="submit" size="lg" className={submitClass} disabled={isCodeRequestBlocked}>
              {isRequestingCode
                ? 'Sending code…'
                : resendCooldownSeconds > 0
                  ? `Wait ${resendCooldownSeconds}s to request again`
                  : 'Send sign-in code'}{' '}
              <ArrowRight size={18} aria-hidden />
            </Button>
          </form>
          <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
            New to DITSCF?{' '}
            {onSwitchToRegister ? (
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="font-bold text-accent hover:underline"
              >
                Create an account
              </button>
            ) : (
              <Link href="/auth/signin?mode=register" className="font-bold text-accent hover:underline">
                Create an account
              </Link>
            )}
          </p>
        </AuthCard>
      ) : (
        <AuthCard
          className="border-0 p-0 shadow-none sm:p-0"
          eyebrow="Sign in · Step 2 of 2"
          title="Check your inbox"
          description={
            <>
              If <strong className="wrap-anywhere font-semibold text-foreground">{email}</strong> is registered, you’ll receive a 6-digit code. Enter it below to sign in.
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
                containerClassName="justify-center"
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? 'code-error' : undefined}
              >
                <InputOTPGroup className="gap-2">
                  {Array.from({ length: LOGIN_CODE_LENGTH }, (_, index) => (
                    <InputOTPSlot key={index} index={index} className={OTP_SLOT_CLASS} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {codeError ? (
                <p id="code-error" role="alert" className="text-center text-sm font-semibold text-destructive">
                  {codeError}
                </p>
              ) : null}
            </div>
            <Button type="submit" size="lg" className={submitClass} disabled={!canVerify}>
              {isSigningIn ? 'Signing in...' : 'Verify and sign in'} <ArrowRight size={18} />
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
                onClick={handleResendCode}
                disabled={isCodeRequestBlocked || isSigningIn}
                className="font-bold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {isRequestingCode
                  ? 'Sending…'
                  : resendCooldownSeconds > 0
                    ? `Resend in ${resendCooldownSeconds}s`
                    : 'Resend code'}
              </button>
            </p>
          </div>
        </AuthCard>
      )}
    </motion.div>
  );
}
