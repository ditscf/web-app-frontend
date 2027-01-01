'use client';

import { cn } from '@/lib/utils';

export type AuthEntryMode = 'sign-in' | 'register';

export function AuthModeTabs({
  mode,
  onModeChange,
  className,
}: {
  mode: AuthEntryMode;
  onModeChange: (mode: AuthEntryMode) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-6 flex rounded-[0.7rem] border border-border bg-muted/40 p-1',
        className,
      )}
      role="tablist"
      aria-label="Sign in or register"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'sign-in'}
        className={cn(
          'flex-1 rounded-[0.55rem] px-3 py-2 text-sm font-semibold transition-colors',
          mode === 'sign-in'
            ? 'bg-card text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground',
        )}
        onClick={() => onModeChange('sign-in')}
      >
        Sign in
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'register'}
        className={cn(
          'flex-1 rounded-[0.55rem] px-3 py-2 text-sm font-semibold transition-colors',
          mode === 'register'
            ? 'bg-card text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground',
        )}
        onClick={() => onModeChange('register')}
      >
        Create account
      </button>
    </div>
  );
}