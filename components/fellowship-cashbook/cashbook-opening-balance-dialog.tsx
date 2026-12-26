'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getUserFacingMessage } from '@/lib/api/errors';
import { setCashbookOpeningBalance } from '@/lib/api/fellowship-cashbook';

interface CashbookOpeningBalanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBalanceTzs: number;
  onSaved: () => void | Promise<void>;
}

export function CashbookOpeningBalanceDialog({
  open,
  onOpenChange,
  currentBalanceTzs,
  onSaved,
}: CashbookOpeningBalanceDialogProps) {
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(String(currentBalanceTzs));
  }, [open, currentBalanceTzs]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const n = Number(draft);
    if (!Number.isInteger(n) || n < 0) {
      toast.error('Enter a whole TZS amount (0 or more).');
      return;
    }
    setIsSaving(true);
    try {
      await setCashbookOpeningBalance(n);
      toast.success('Opening balance updated.');
      onOpenChange(false);
      await onSaved();
    } catch (error) {
      toast.error(getUserFacingMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Set opening balance</AlertDialogTitle>
        </AlertDialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="opening-balance">Opening balance (TZS)</Label>
            <Input
              id="opening-balance"
              inputMode="numeric"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}