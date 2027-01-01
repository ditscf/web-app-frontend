'use client';

import { ArrowLeft, ArrowRight, CalendarIcon, Check, CircleAlert, ClipboardCheck, GraduationCap, Mail, PencilLine, UserRound } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  useEffect,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { registerApplication, registerAssociateApplication } from '@/lib/api/applications';
import { getUserFacingMessage, toApiError } from '@/lib/api/errors';
import {
  getCoursesForStudyClass,
  studyClasses,
  yearOfStudyJoinedError,
  yearOfStudyJoinedHint,
  yearOfStudyJoinedLabel,
  yearOfStudyJoinedPlaceholder,
  intakeYearsForRegistration,
} from '@/lib/onboarding-options';
import { cn } from '@/lib/utils';
import { isValidEmail, isValidPhone } from '@/lib/validation';

type SignUpStep = 'basic' | 'contact' | 'education' | 'review';

interface SignUpData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  studyClass: string;
  course: string;
  yearOfStudy: string;
}

type SignUpField = keyof SignUpData;
type SignUpErrors = Partial<Record<SignUpField, string>>;

interface StepConfig {
  id: SignUpStep;
  eyebrow: string;
  title: string;
  description?: string;
  fields: readonly SignUpField[];
  focusId: string | null;
}

const STEPS: readonly StepConfig[] = [
  {
    id: 'basic',
    eyebrow: 'Basic information',
    title: 'Basic information',
    fields: ['firstName', 'lastName', 'dateOfBirth'],
    focusId: 'firstName',
  },
  {
    id: 'contact',
    eyebrow: 'Contact details',
    title: 'How can we reach you?',
    description: "You'll use this email to sign in to DITSCF.",
    fields: ['email', 'phone'],
    focusId: 'email',
  },
  {
    id: 'education',
    eyebrow: 'Education',
    title: 'Where are you studying?',
    description:
      'Choose your class and course, then the academic year you started at DIT.',
    fields: ['studyClass', 'course', 'yearOfStudy'],
    focusId: 'studyClass',
  },
  {
    id: 'review',
    eyebrow: 'Review',
    title: 'Review your application',
    description:
      'Check your details below. Use Edit to update a section before submitting.',
    fields: [],
    focusId: null,
  },
];

const STEP_ICONS = [UserRound, Mail, GraduationCap, ClipboardCheck];

const REVIEW_STEP_INDEX = STEPS.length - 1;

const INITIAL_DATA: SignUpData = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  email: '',
  phone: '',
  studyClass: '',
  course: '',
  yearOfStudy: '',
};

// Match the API's length limits for these fields.
const NAME_MAX_LENGTH = 80;
const PHONE_MAX_LENGTH = 32;

const INPUT_CLASS =
  'placeholder:font-semibold placeholder:text-muted-foreground';

function getTodayIsoDate(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function parseIsoDate(isoDate: string): Date | undefined {
  if (!isoDate) return undefined;
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function getFieldError(
  field: SignUpField,
  data: SignUpData,
): string | undefined {
  switch (field) {
    case 'firstName':
      return data.firstName ? undefined : 'Enter your first name.';
    case 'lastName':
      return data.lastName ? undefined : 'Enter your last name.';
    case 'dateOfBirth':
      if (!data.dateOfBirth) return 'Enter your date of birth.';
      return data.dateOfBirth > getTodayIsoDate()
        ? "Date of birth can't be in the future."
        : undefined;
    case 'email':
      if (!data.email) return 'Enter your email address.';
      return isValidEmail(data.email)
        ? undefined
        : 'Enter a valid email address, like name@example.com.';
    case 'phone':
      if (!data.phone) return 'Enter your phone number.';
      return isValidPhone(data.phone)
        ? undefined
        : 'Enter a valid phone number, like +255 745 000 000.';
    case 'studyClass':
      return data.studyClass ? undefined : 'Choose your class.';
    case 'course':
      return data.course ? undefined : 'Choose your course.';
    case 'yearOfStudy':
      return data.yearOfStudy ? undefined : yearOfStudyJoinedError;
  }
}

function trimTextFields(data: SignUpData): SignUpData {
  return {
    ...data,
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    email: data.email.trim(),
    phone: data.phone.trim(),
  };
}

function getErrorProps(field: SignUpField, error: string | undefined) {
  return {
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${field}-error` : undefined,
  };
}

export function SignUpForm({
  registrationKind,
  onRegistrationKindChange,
  onSwitchToSignIn,
}: {
  registrationKind: 'member' | 'associate';
  onRegistrationKindChange: (kind: 'member' | 'associate') => void;
  onSwitchToSignIn?: () => void;
}) {
  const isAssociateRegistration = registrationKind === 'associate';
  const intakeYears = intakeYearsForRegistration(registrationKind);
  const [stepIndex, setStepIndex] = useState(0);
  const [data, setData] = useState<SignUpData>(INITIAL_DATA);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [isReturningToReview, setIsReturningToReview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const isLocked = isSubmitting || isSubmitted;
  const step = STEPS[stepIndex];
  const isReviewStep = step.id === 'review';
  const courses = getCoursesForStudyClass(data.studyClass);

  useEffect(() => {
    if (step.focusId) document.getElementById(step.focusId)?.focus();
  }, [step.focusId]);

  function updateField<Field extends SignUpField>(
    field: Field,
    value: SignUpData[Field],
  ) {
    setData((current) => ({ ...current, [field]: value }));
    if (errors[field])
      setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleStudyClassChange(studyClass: string) {
    setData((current) => ({
      ...current,
      studyClass,
      course: getCoursesForStudyClass(studyClass).includes(current.course)
        ? current.course
        : '',
    }));
    if (errors.studyClass)
      setErrors((current) => ({ ...current, studyClass: undefined }));
  }

  function goToStep(index: number) {
    setErrors({});
    setSubmissionError(null);
    setStepIndex(index);
  }

  function handleBack() {
    setIsReturningToReview(false);
    goToStep(stepIndex - 1);
  }

  function handleEditStep(stepId: SignUpStep) {
    setIsReturningToReview(true);
    goToStep(STEPS.findIndex((candidate) => candidate.id === stepId));
  }

  async function submitApplication() {
    if (isLocked) return;

    setSubmissionError(null);
    setIsSubmitting(true);
    try {
      if (isAssociateRegistration) {
        await registerAssociateApplication(data);
      } else {
        await registerApplication(data);
      }
    } catch (error) {
      const apiError = toApiError(error);
      const description =
        apiError.kind === 'validation'
          ? apiError.messages.join(' ')
          : getUserFacingMessage(error);
      setSubmissionError(description);
      return;
    } finally {
      setIsSubmitting(false);
    }

    setIsSubmitted(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isReviewStep) {
      void submitApplication();
      return;
    }

    const trimmedData = trimTextFields(data);
    const stepErrors: SignUpErrors = {};
    for (const field of step.fields) {
      stepErrors[field] = getFieldError(field, trimmedData);
    }
    setData(trimmedData);

    const firstInvalidField = step.fields.find((field) => stepErrors[field]);
    if (firstInvalidField) {
      setErrors(stepErrors);
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    if (isReturningToReview) {
      setIsReturningToReview(false);
      goToStep(REVIEW_STEP_INDEX);
      return;
    }

    goToStep(stepIndex + 1);
  }

  return (
    <div className='mx-auto grid w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-overlay'>
      <aside className='border-b border-border bg-muted/40 px-5 py-5 text-foreground sm:px-8'>
        <p className='mb-4 text-xs font-semibold tracking-widest text-[#104366] uppercase'>
          {isAssociateRegistration ? 'Associate registration' : 'Student registration'}
        </p>
        <StepProgress currentIndex={stepIndex} isSubmitted={isSubmitted} />
      </aside>
      <div className='min-w-0 bg-card text-foreground'>
        {isSubmitted ? (
          <AuthCard
            eyebrow='Registration'
            title='Application received'
            description="Your application is under review. We'll email you once it's accepted."
            className='border-0 bg-transparent shadow-none sm:px-10 sm:py-9'
          >
            <motion.div className="flex flex-wrap gap-4">
              {onSwitchToSignIn ? (
                <button
                  type="button"
                  onClick={onSwitchToSignIn}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                >
                  <ArrowLeft size={16} /> Sign in when approved
                </button>
              ) : (
                <Link
                  href="/auth/signin"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                >
                  <ArrowLeft size={16} /> Sign in when approved
                </Link>
              )}
            </motion.div>
          </AuthCard>
        ) : (
          <motion.div
            key={step.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <AuthCard
              title={step.id === 'education' && isAssociateRegistration ? 'Your DIT studies' : step.title}
              description={
                step.id === 'education' && isAssociateRegistration
                  ? 'Choose your class, course, and intake year (from 2010/2011 onward).'
                  : step.id === 'education'
                    ? 'Choose your class, course, and intake year (from 2021/2022 onward).'
                    : step.description
              }
              className='border-0 bg-transparent shadow-none sm:px-10 sm:py-9'
            >
              <form noValidate onSubmit={handleSubmit} className='space-y-5'>
                {step.id === 'basic' ? (
                  <>
                    <RegistrationKindField
                      value={registrationKind}
                      onChange={(kind) => {
                        onRegistrationKindChange(kind);
                        const allowed = intakeYearsForRegistration(kind);
                        if (data.yearOfStudy && !allowed.includes(data.yearOfStudy)) {
                          updateField('yearOfStudy', '');
                        }
                      }}
                      disabled={isLocked}
                    />
                    <div className='grid gap-5 sm:grid-cols-2'>
                      <TextField
                        field='firstName'
                        label='First name'
                        error={errors.firstName}
                        autoComplete='given-name'
                        maxLength={NAME_MAX_LENGTH}
                        value={data.firstName}
                        onChange={(event) =>
                          updateField('firstName', event.target.value)
                        }
                      />
                      <TextField
                        field='lastName'
                        label='Last name'
                        error={errors.lastName}
                        autoComplete='family-name'
                        maxLength={NAME_MAX_LENGTH}
                        value={data.lastName}
                        onChange={(event) =>
                          updateField('lastName', event.target.value)
                        }
                      />
                    </div>
                    <DateOfBirthField
                      value={data.dateOfBirth}
                      error={errors.dateOfBirth}
                      disabled={isLocked}
                      onChange={(value) => updateField('dateOfBirth', value)}
                    />
                  </>
                ) : null}

                {step.id === 'contact' ? (
                  <div className='grid gap-5 sm:grid-cols-2'>
                    <TextField
                      field='email'
                      label='Email address'
                      error={errors.email}
                      type='email'
                      inputMode='email'
                      autoComplete='email'
                      placeholder='you@example.com'
                      value={data.email}
                      onChange={(event) => updateField('email', event.target.value)}
                    />
                    <TextField
                      field='phone'
                      label='Phone number'
                      error={errors.phone}
                      type='tel'
                      inputMode='tel'
                      autoComplete='tel'
                      maxLength={PHONE_MAX_LENGTH}
                      placeholder='+255 745 000 000'
                      value={data.phone}
                      onChange={(event) => updateField('phone', event.target.value)}
                    />
                  </div>
                ) : null}

                {step.id === 'education' ? (
                  <div className='grid gap-5 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:[&>:first-child]:col-span-2'>
                    <FormField
                      id='studyClass'
                      label='Class'
                      error={errors.studyClass}
                    >
                      <Select
                        name='studyClass'
                        value={data.studyClass}
                        onValueChange={handleStudyClassChange}
                      >
                        <SelectTrigger
                          id='studyClass'
                          {...getErrorProps('studyClass', errors.studyClass)}
                        >
                          <SelectValue placeholder='Choose your class' />
                        </SelectTrigger>
                        <SelectContent>
                          {studyClasses.map((studyClass) => (
                            <SelectItem key={studyClass} value={studyClass}>
                              {studyClass}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormField>
                    <FormField id='course' label='Course' error={errors.course}>
                      <Select
                        name='course'
                        value={data.course}
                        onValueChange={(value) => updateField('course', value)}
                        disabled={!data.studyClass}
                      >
                        <SelectTrigger
                          id='course'
                          {...getErrorProps('course', errors.course)}
                        >
                          <SelectValue
                            placeholder={
                              data.studyClass
                                ? 'Choose your course'
                                : 'Choose your class first'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {courses.map((course) => (
                            <SelectItem key={course} value={course}>
                              {course}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormField>
                    <FormField
                      id='yearOfStudy'
                      label={yearOfStudyJoinedLabel}
                      hint={yearOfStudyJoinedHint}
                      error={errors.yearOfStudy}
                    >
                      <Select
                        name='yearOfStudy'
                        value={data.yearOfStudy}
                        onValueChange={(value) => updateField('yearOfStudy', value)}
                      >
                        <SelectTrigger
                          id='yearOfStudy'
                          aria-invalid={Boolean(errors.yearOfStudy)}
                          aria-describedby={
                            errors.yearOfStudy ? 'yearOfStudy-error' : 'yearOfStudy-hint'
                          }
                        >
                          <SelectValue placeholder={yearOfStudyJoinedPlaceholder} />
                        </SelectTrigger>
                        <SelectContent>
                          {intakeYears.map((year) => (
                            <SelectItem key={year} value={year}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormField>
                  </div>
                ) : null}

                {isReviewStep ? (
                  <div className='grid gap-3'>
                    <ReviewSection
                      title='Basic information'
                      icon={UserRound}
                      isEditDisabled={isLocked}
                      onEdit={() => handleEditStep('basic')}
                    >
                      <ReviewItem label='First name' value={data.firstName} />
                      <ReviewItem label='Last name' value={data.lastName} />
                      <ReviewItem
                        label='Date of birth'
                        value={formatDate(data.dateOfBirth)}
                      />
                    </ReviewSection>
                    <ReviewSection
                      title='Contact details'
                      icon={Mail}
                      isEditDisabled={isLocked}
                      onEdit={() => handleEditStep('contact')}
                    >
                      <ReviewItem
                        label='Email address'
                        value={data.email}
                      />
                      <ReviewItem label='Phone number' value={data.phone} />
                    </ReviewSection>
                    <ReviewSection
                      title='Education'
                      icon={GraduationCap}
                      isEditDisabled={isLocked}
                      onEdit={() => handleEditStep('education')}
                    >
                      <ReviewItem label='Class' value={data.studyClass} />
                      <ReviewItem label={yearOfStudyJoinedLabel} value={data.yearOfStudy} />
                      <ReviewItem
                        label='Course'
                        value={data.course}
                        className='sm:col-span-2'
                      />
                    </ReviewSection>
                  </div>
                ) : null}

                {submissionError ? (
                  <div role='alert' className='flex gap-3 border border-destructive/30 bg-destructive/5 p-4 text-sm'>
                    <CircleAlert size={18} className='mt-0.5 shrink-0 text-destructive' />
                    <div>
                      <p className='font-semibold'>We couldn&apos;t submit your application</p>
                      <p className='mt-1 text-muted-foreground'>{submissionError}</p>
                    </div>
                  </div>
                ) : null}

                <div className='flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5'>
                  {stepIndex > 0 ? (
                    <Button
                      type='button'
                      variant='ghost'
                      className='mr-auto px-3'
                      size='lg'
                      onClick={handleBack}
                      disabled={isLocked}
                    >
                      <ArrowLeft size={18} /> Back
                    </Button>
                  ) : null}
                  <Button
                    type='submit'
                    size='lg'
                    className='bg-[#104366] px-5 text-white hover:bg-[#e2a54d] hover:text-[#091f36]'
                    disabled={isLocked}
                  >
                    {isReviewStep ? (
                      isSubmitting ? (
                        'Submitting...'
                      ) : (
                        <>
                          Submit application <ArrowRight size={18} />
                        </>
                      )
                    ) : (
                      <>
                        {isReturningToReview ? 'Back to review' : 'Continue'}{' '}
                        <ArrowRight size={18} />
                      </>
                    )}
                  </Button>
                </div>
              </form>
              {stepIndex === 0 ? (
                <p className='mt-6 text-center text-sm text-muted-foreground'>
                  Already have an account?{' '}
                  {onSwitchToSignIn ? (
                    <button
                      type="button"
                      onClick={onSwitchToSignIn}
                      className="font-bold text-accent hover:underline"
                    >
                      Sign in
                    </button>
                  ) : (
                    <Link href="/auth/signin" className="font-bold text-accent hover:underline">
                      Sign in
                    </Link>
                  )}
                </p>
              ) : null}
            </AuthCard>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function RegistrationKindField({
  value,
  onChange,
  disabled,
}: {
  value: 'member' | 'associate';
  onChange: (kind: 'member' | 'associate') => void;
  disabled: boolean;
}) {
  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="text-sm font-semibold text-foreground">I am registering as</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label
          className={cn(
            'flex cursor-pointer flex-col gap-1 rounded-lg border p-4 text-sm transition-colors',
            value === 'member'
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/40',
          )}
        >
          <input
            type="radio"
            name="registration-kind"
            value="member"
            checked={value === 'member'}
            onChange={() => onChange('member')}
            className="sr-only"
          />
          <span className="font-semibold text-foreground">Current student</span>
          <span className="text-muted-foreground">Active fellowship member</span>
        </label>
        <label
          className={cn(
            'flex cursor-pointer flex-col gap-1 rounded-lg border p-4 text-sm transition-colors',
            value === 'associate'
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/40',
          )}
        >
          <input
            type="radio"
            name="registration-kind"
            value="associate"
            checked={value === 'associate'}
            onChange={() => onChange('associate')}
            className="sr-only"
          />
          <span className="font-semibold text-foreground">DIT alumni</span>
          <span className="text-muted-foreground">Associate member</span>
        </label>
      </div>
    </fieldset>
  );
}

function StepProgress({ currentIndex, isSubmitted }: { currentIndex: number; isSubmitted: boolean }) {
  return (
    <nav aria-label='Registration progress'>
      <ol className='grid grid-cols-4 gap-2 sm:gap-4'>
        {STEPS.map((step, index) => {
          const complete = isSubmitted || index < currentIndex;
          const active = !isSubmitted && index === currentIndex;
          const Icon = STEP_ICONS[index];

          return (
            <li
              key={step.id}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'relative flex min-w-0 flex-col items-start gap-2 sm:gap-3',
                index < STEPS.length - 1 && 'after:absolute after:top-4 after:right-0 after:left-10 after:h-px after:bg-border sm:after:top-5 sm:after:left-12',
                complete && 'after:bg-accent',
              )}
            >
              <span className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full border sm:size-10',
                complete && 'border-accent bg-accent text-accent-foreground',
                active && 'border-primary bg-primary text-primary-foreground ring-2 ring-primary/45 ring-offset-2 ring-offset-secondary',
                !active && !complete && 'border-border bg-card text-muted-foreground',
              )}>
                {complete ? <Check size={16} aria-hidden /> : <Icon size={16} aria-hidden />}
              </span>
                <p className={cn('text-xs font-semibold leading-tight sm:text-sm', !complete && !active && 'text-muted-foreground')}>
                  {step.eyebrow}
                </p>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className='min-w-0 space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      {hint ? (
        <p id={`${id}-hint`} className='text-sm leading-relaxed text-muted-foreground'>
          {hint}
        </p>
      ) : null}
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role='alert' className='text-sm font-semibold text-destructive'>
      {message}
    </p>
  );
}

function TextField({
  field,
  label,
  error,
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'id' | 'name'> & {
  field: SignUpField;
  label: string;
  error?: string;
}) {
  return (
    <FormField id={field} label={label} error={error}>
      <Input
        id={field}
        name={field}
        {...getErrorProps(field, error)}
        className={cn(INPUT_CLASS, className)}
        {...props}
      />
    </FormField>
  );
}

function DateOfBirthField({
  value,
  error,
  disabled,
  onChange,
}: {
  value: string;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);

  return (
    <FormField id='dateOfBirth' label='Date of birth' error={error}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id='dateOfBirth'
            type='button'
            variant='ghost'
            disabled={disabled}
            {...getErrorProps('dateOfBirth', error)}
            className={cn(
              'h-11 w-full justify-start border border-input px-3 text-base font-normal normal-case tracking-normal hover:bg-muted focus-visible:border-ring md:text-sm',
              !value && 'font-semibold text-muted-foreground',
              error && 'border-destructive',
            )}
          >
            <span className='flex items-center gap-2'>
              <CalendarIcon className='size-4 shrink-0' data-icon='inline-start' />
              {value ? formatDate(value) : 'Pick a date'}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-auto p-0' align='start'>
          <Calendar
            mode='single'
            captionLayout='dropdown'
            selected={selected}
            defaultMonth={selected ?? new Date(2000, 0)}
            startMonth={new Date(1920, 0)}
            endMonth={new Date()}
            disabled={{ after: new Date() }}
            onSelect={(date) => {
              if (!date) return;
              onChange(toIsoDate(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </FormField>
  );
}

function ReviewSection({
  title,
  icon: Icon,
  isEditDisabled,
  onEdit,
  children,
}: {
  title: string;
  icon: typeof UserRound;
  isEditDisabled: boolean;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-[0.85rem] border border-border bg-linear-to-br from-muted/45 to-card p-4 sm:px-5">
      <div className='flex items-center justify-between gap-3'>
        <h2 className='flex items-center gap-2 text-base font-semibold text-foreground'><span className='grid size-8 shrink-0 place-items-center rounded-[0.6rem] bg-[#104366]/10 text-[#104366]'><Icon size={16} aria-hidden /></span>{title}</h2>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='text-accent'
          aria-label={`Edit ${title.toLowerCase()}`}
          disabled={isEditDisabled}
          onClick={onEdit}
        >
          <PencilLine size={14} /> Edit
        </Button>
      </div>
      <dl className='mt-3 grid gap-x-5 gap-y-3 border-t border-border pt-3 sm:grid-cols-2'>{children}</dl>
    </section>
  );
}

function ReviewItem({
  label,
  value,
  className,
  valueClassName,
}: {
  label: string;
  value: string;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <div className={className}>
      <dt className='text-xs font-semibold text-muted-foreground'>{label}</dt>
      <dd
        className={cn(
          'mt-0.5 text-sm font-semibold wrap-anywhere text-foreground',
          valueClassName,
        )}
      >
        {value}
      </dd>
    </div>
  );
}
