'use client';

import { Mail, PencilLine } from 'lucide-react';
import { useState } from 'react';
import { dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { EmailChangeDialog } from '@/components/profile/email-change-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Profile } from '@/lib/api/profile';
import { cn } from '@/lib/utils';

interface EmailChangeCardProps {
  email: string;
  onChanged: (profile: Profile) => void;
}

export function EmailChangeCard({ email, onChanged }: EmailChangeCardProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <Card className={cn('min-w-0 gap-0 p-5 sm:p-6', dashboardCardClassName)}>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[0.7rem] bg-accent/10 text-accent">
                <Mail size={20} aria-hidden />
              </div>
              <h2 className="pt-2 text-lg font-bold text-foreground">
                Sign-in email
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 normal-case tracking-normal text-accent"
              onClick={() => setIsDialogOpen(true)}
            >
              <PencilLine size={14} aria-hidden />
              Change email
            </Button>
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="break-all text-sm font-semibold text-foreground">
              {email}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign-in codes are sent to this address.
            </p>
          </div>
        </div>
      </Card>

      <EmailChangeDialog
        email={email}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onChanged={onChanged}
      />
    </>
  );
}