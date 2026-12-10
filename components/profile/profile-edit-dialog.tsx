'use client';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ProfileDetailsForm } from '@/components/profile/profile-details-form';
import type { Profile, ProfileChanges } from '@/lib/api/profile';

interface ProfileEditDialogProps {
  profile: Profile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (profile: Profile, changes: ProfileChanges) => void;
}

export function ProfileEditDialog({
  profile,
  open,
  onOpenChange,
  onSaved,
}: ProfileEditDialogProps) {
  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
  }

  function handleSaved(updated: Profile, changes: ProfileChanges) {
    onSaved(updated, changes);
    onOpenChange(false);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-h-[min(90vh,48rem)] overflow-y-auto sm:max-w-2xl">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle>Edit profile details</AlertDialogTitle>
        </AlertDialogHeader>
        {open ? (
          <ProfileDetailsForm
            profile={profile}
            onSaved={handleSaved}
            onCancel={() => onOpenChange(false)}
            cancelLabel="Close"
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}