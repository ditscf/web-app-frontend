'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getUserFacingMessage } from '@/lib/api/errors';
import {
  createCashbookEntry,
  updateCashbookEntry,
  type CashbookEntry,
  type CashbookEntryType,
} from '@/lib/api/fellowship-cashbook';
import { optionsForEntryType } from '@/lib/fellowship-cashbook-categories';

export interface CashbookEntryDialogInitial {
  occurredOn: string;
  entryType: CashbookEntryType;
  category: string;
  amountTzs: number;
  description: string;
}

interface CashbookEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'add' | 'edit';
  entryId?: string;
  initialValues?: CashbookEntryDialogInitial;
  onSaved: () => void | Promise<void>;
}

function parseWholeTzs(draft: string): number | null {
  if (draft.trim() === '') return null;
  const n = Number(draft);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

function groupOptions(entryType: CashbookEntryType) {
  const options = optionsForEntryType(entryType);
  const groups = new Map<string, typeof options>();
  for (const item of options) {
    const key = item.group;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  return [...groups.entries()];
}

export function CashbookEntryDialog({
  open,
  onOpenChange,
  mode,
  entryId,
  initialValues,
  onSaved,
}: CashbookEntryDialogProps) {
  const [entryType, setEntryType] = useState<CashbookEntryType>('EXPENSE');
  const [occurredOn, setOccurredOn] = useState('');
  const [category, setCategory] = useState('');
  const [amountDraft, setAmountDraft] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const grouped = useMemo(() => groupOptions(entryType), [entryType]);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialValues) {
      setEntryType(initialValues.entryType);
      setOccurredOn(initialValues.occurredOn);
      setCategory(initialValues.category);
      setAmountDraft(String(initialValues.amountTzs));
      setDescription(initialValues.description);
      return;
    }
    setEntryType('EXPENSE');
    setOccurredOn('');
    setCategory('');
    setAmountDraft('');
    setDescription('');
  }, [open, mode, initialValues]);

  useEffect(() => {
    if (mode === 'edit') return;
    setCategory('');
  }, [entryType, mode]);

  function handleClose() {
    if (isSaving) return;
    onOpenChange(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredOn)) {
      toast.error('Enter the date as YYYY-MM-DD.');
      return;
    }
    if (!category) {
      toast.error('Select a category.');
      return;
    }
    const amountTzs = parseWholeTzs(amountDraft);
    if (amountTzs === null) {
      toast.error('Enter a whole TZS amount of at least 1.');
      return;
    }
    const trimmedDescription = description.trim();
    if (entryType === 'INCOME' && trimmedDescription.length < 1) {
      toast.error('Description is required for other income.');
      return;
    }

    setIsSaving(true);
    try {
      if (mode === 'add') {
        await createCashbookEntry({
          entryType,
          occurredOn,
          category,
          amountTzs,
          description: trimmedDescription || undefined,
        });
        toast.success('Cashbook entry saved.');
      } else if (entryId) {
        await updateCashbookEntry(entryId, {
          occurredOn,
          category,
          amountTzs,
          description: trimmedDescription || undefined,
        });
        toast.success('Cashbook entry updated.');
      }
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
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {mode === 'add' ? 'Add ledger entry' : 'Edit ledger entry'}
          </AlertDialogTitle>
        </AlertDialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === 'add' ? (
            <div className="space-y-2">
              <Label htmlFor="cashbook-entry-type">Type</Label>
              <Select
                value={entryType}
                onValueChange={(v) => setEntryType(v as CashbookEntryType)}
              >
                <SelectTrigger id="cashbook-entry-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPENSE">Expense</SelectItem>
                  <SelectItem value="INCOME">Other income</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="cashbook-occurred-on">Date</Label>
            <Input
              id="cashbook-occurred-on"
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashbook-category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="cashbook-category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {grouped.map(([groupLabel, items]) => (
                  <SelectGroup key={groupLabel}>
                    <SelectLabel>{groupLabel}</SelectLabel>
                    {items.map((item) => (
                      <SelectItem key={item.code} value={item.code}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashbook-amount">Amount (TZS)</Label>
            <Input
              id="cashbook-amount"
              inputMode="numeric"
              value={amountDraft}
              onChange={(e) => setAmountDraft(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cashbook-description">
              Description
              {entryType === 'INCOME' ? ' (required)' : ' (optional)'}
            </Label>
            <Textarea
              id="cashbook-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Saving…' : mode === 'add' ? 'Save entry' : 'Update entry'}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function toCashbookEntryInitial(entry: CashbookEntry): CashbookEntryDialogInitial {
  const category =
    entry.entryType === 'INCOME'
      ? entry.incomeCategory ?? ''
      : entry.expenseCategory ?? '';
  return {
    occurredOn: entry.occurredOn,
    entryType: entry.entryType,
    category,
    amountTzs: entry.amountTzs,
    description: entry.description ?? '',
  };
}