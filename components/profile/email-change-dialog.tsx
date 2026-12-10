'use client';

import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import {
  getUserFacingMessage,
  toApiError,
  type ApiError,
} from '@/lib/api/errors';
import {
  confirmEmailChange,
  requestEmailChange,
  type Profile,
} from '@/lib/api/profile';
import { cn } from '@/lib/utils';
import {
  LOGIN_CODE_LENGTH,
  loginCodeSchema,
  loginEmailSchema,
} from '@/lib/validation';

type EmailChangeStep =
  | { step: 'email' }
  | { step: 'code'; newEmail: string; expiresAt: string };

const NEW_EMAIL_INPUT_ID = 'new-email';
const CODE_INPUT_ID = 'email-change-code';
const SERVICE_UNAVAILABLE_STATUS = 503;

function formatExpiryTime(isoDateTime: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeStyle: 'short' }).format(
    new Date(isoDateTime),
  );
}

function getRequestErrorMessage(apiError: ApiError): string {
  if (apiError.status === SERVICE_UNAVAILABLE_STATUS) return apiError.message;
  return getUserFacingMessage(apiError);
}

interface EmailChangeDialogProps {
  email: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: (profile: Profile) => void;
}

export function EmailChangeDialog({
  email,
  open,
  onOpenChange,
  onChanged,
}: EmailChangeDialogProps) {
  const [state, setState] = useState<EmailChangeStep>({ step: 'email' });
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const isBusy = isSending || isConfirming;
  const canConfirm =
    loginCodeSchema.safeParse(code).success && !isConfirming && !isSending;

  function resetForm() {
    setState({ step: 'email' });
    setNewEmail('');
    setEmailError(null);
    setCode('');
    setCodeError(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isBusy) return;
    if (!nextOpen) resetForm();
    onOpenChange(nextOpen);
  }

  function handleClose() {
    if (isBusy) return;
    resetForm();
    onOpenChange(false);
  }

  function handleUseDifferentEmail() {
    setCode('');
    setCodeError(null);
    setState({ step: 'email' });
  }

  function handleCodeChange(value: string) {
    setCode(value);
    if (codeError) setCodeError(null);
  }

  async function handleRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const parsedEmail = loginEmailSchema.safeParse(newEmail);
    if (!parsedEmail.success) {
      setEmailError(
        parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address.',
      );
      return;
    }
    if (parsedEmail.data.toLowerCase() === email.toLowerCase()) {
      setEmailError('This is already your email.');
      return;
    }

    setIsSending(true);
    try {
      const { expiresAt } = await requestEmailChange(parsedEmail.data);
      setNewEmail(parsedEmail.data);
      setCode('');
      setCodeError(null);
      setState({ step: 'code', newEmail: parsedEmail.data, expiresAt });
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      setEmailError(getRequestErrorMessage(apiError));
    } finally {
      setIsSending(false);
    }
  }

  async function handleResendCode() {
    if (state.step !== 'code' || isSending) return;

    setIsSending(true);
    setCode('');
    setCodeError(null);
    try {
      const { expiresAt } = await requestEmailChange(state.newEmail);
      setState({ step: 'code', newEmail: state.newEmail, expiresAt });
      toast.info('A new code is on its way', {
        description: `Check ${state.newEmail} for a fresh code.`,
      });
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      toast.error("We couldn't send a new code", {
        description: getRequestErrorMessage(apiError),
      });
    } finally {
      setIsSending(false);
      document.getElementById(CODE_INPUT_ID)?.focus();
    }
  }

  async function handleConfirmSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canConfirm) return;

    setIsConfirming(true);
    try {
      const profile = await confirmEmailChange(code);
      resetForm();
      onChanged(profile);
      onOpenChange(false);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === 'unauthenticated') return;
      if (apiError.kind === 'validation' || apiError.kind === 'conflict') {
        setCode('');
        setCodeError(apiError.message);
        return;
      }
      toast.error("We couldn't change your email", {
        description: getUserFacingMessage(error),
      });
    } finally {
      setIsConfirming(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-h-[min(90vh,48rem)] overflow-y-auto sm:max-w-lg">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle>Change sign-in email</AlertDialogTitle>
        </AlertDialogHeader>

        {open && state.step === 'email' ? (
          <form noValidate onSubmit={handleRequestSubmit} className="grid gap-5">
            <p className="text-sm text-muted-foreground">
              We&apos;ll send a {LOGIN_CODE_LENGTH}-digit code to the new address.
              Your email changes only after you enter it.
            </p>
            <div className="space-y-2">
              <Label htmlFor={NEW_EMAIL_INPUT_ID}>New email address</Label>
              <Input
                id={NEW_EMAIL_INPUT_ID}
                name="newEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                autoFocus
                value={newEmail}
                disabled={isSending}
                onChange={(event) => {
                  setNewEmail(event.target.value);
                  if (emailError) setEmailError(null);
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={
                  emailError ? `${NEW_EMAIL_INPUT_ID}-error` : undefined
                }
                className={cn(
                  'placeholder:font-semibold placeholder:text-muted-foreground',
                  emailError && 'border-destructive focus:border-destructive',
                )}
              />
              {emailError ? (
                <p
                  id={`${NEW_EMAIL_INPUT_ID}-error`}
                  role="alert"
                  className="text-sm font-semibold text-destructive"
                >
                  {emailError}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSending}
              >
                Close
              </Button>
              <Button type="submit" disabled={isSending}>
                {isSending ? 'Sending code…' : 'Send code'}
              </Button>
            </div>
          </form>
        ) : null}

        {open && state.step === 'code' ? (
          <div className="grid gap-5">
            <p className="text-sm text-muted-foreground">
              We sent a {LOGIN_CODE_LENGTH}-digit code to{' '}
              <strong className="break-all font-bold text-foreground">
                {state.newEmail}
              </strong>
              . It expires at {formatExpiryTime(state.expiresAt)}.
            </p>
            <form onSubmit={handleConfirmSubmit} className="grid gap-5">
              <div className="space-y-2">
                <Label htmlFor={CODE_INPUT_ID}>Confirmation code</Label>
                <InputOTP
                  id={CODE_INPUT_ID}
                  maxLength={LOGIN_CODE_LENGTH}
                  value={code}
                  onChange={handleCodeChange}
                  disabled={isConfirming}
                  autoFocus
                >
                  <InputOTPGroup>
                    {Array.from({ length: LOGIN_CODE_LENGTH }, (_, index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                {codeError ? (
                  <p
                    role="alert"
                    className="text-sm font-semibold text-destructive"
                  >
                    {codeError}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isConfirming}
                >
                  Close
                </Button>
                <Button type="submit" disabled={!canConfirm}>
                  {isConfirming ? 'Confirming…' : 'Confirm'}
                </Button>
              </div>
            </form>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-3"
                onClick={handleUseDifferentEmail}
                disabled={isConfirming || isSending}
              >
                <ArrowLeft size={16} aria-hidden />
                Use a different email
              </Button>
              <p className="text-muted-foreground">
                Didn&apos;t get it?{' '}
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isSending || isConfirming}
                  className="rounded-full font-bold text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  {isSending ? 'Sending…' : 'Resend code'}
                </button>
              </p>
            </div>
          </div>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}