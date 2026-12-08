import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function AuthCard({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'w-full border border-border bg-card p-5 text-foreground shadow-overlay sm:p-8',
        className,
      )}
    >
      {eyebrow ? (
        <p className='mb-2 text-xs font-semibold uppercase tracking-widest text-accent'>
          {eyebrow}
        </p>
      ) : null}
      <h1 className='text-2xl font-bold leading-tight tracking-tight sm:text-3xl'>
        {title}
      </h1>
      {description ? (
        <div className='mt-2 text-sm leading-6 text-muted-foreground'>
          {description}
        </div>
      ) : null}
      <div className='mt-6'>{children}</div>
    </section>
  );
}
