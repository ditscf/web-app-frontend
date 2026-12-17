'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  campusBlockLabels,
  campusBlocks,
  type CampusBlock,
  type ResidencyType,
} from '@/lib/onboarding-options';
import { cn } from '@/lib/utils';

export interface ResidencyFormValue {
  type: ResidencyType | '';
  campusBlock: CampusBlock | '';
  offCampusLocation: string;
}

type ResidencyFieldsProps = {
  value: ResidencyFormValue;
  onChange: (value: ResidencyFormValue) => void;
  idPrefix?: string;
  locationError?: string | null;
  blockError?: string | null;
};

export function ResidencyFields({
  value,
  onChange,
  idPrefix = 'residency',
  locationError,
  blockError,
}: ResidencyFieldsProps) {
  function setType(type: ResidencyType) {
    onChange({
      type,
      campusBlock: type === 'IN_CAMPUS' ? value.campusBlock : '',
      offCampusLocation: type === 'OFF_CAMPUS' ? value.offCampusLocation : '',
    });
  }

  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="text-sm font-semibold">Where do you stay?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label
            className={cn(
              'flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:bg-muted has-checked:border-primary has-checked:bg-primary/5',
            )}
          >
            <input
              type="radio"
              name={`${idPrefix}-type`}
              checked={value.type === 'IN_CAMPUS'}
              onChange={() => setType('IN_CAMPUS')}
              className="size-4 accent-primary"
            />
            On campus
          </label>
          <label
            className={cn(
              'flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold transition hover:bg-muted has-checked:border-primary has-checked:bg-primary/5',
            )}
          >
            <input
              type="radio"
              name={`${idPrefix}-type`}
              checked={value.type === 'OFF_CAMPUS'}
              onChange={() => setType('OFF_CAMPUS')}
              className="size-4 accent-primary"
            />
            Off campus
          </label>
        </div>
      </fieldset>

      {value.type === 'IN_CAMPUS' && (
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-block`}>Hostel or block</Label>
          <select
            id={`${idPrefix}-block`}
            value={value.campusBlock}
            onChange={(event) =>
              onChange({
                ...value,
                campusBlock: event.target.value as CampusBlock,
              })
            }
            className={cn(
              'flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm',
              blockError && 'border-destructive',
            )}
          >
            <option value="">Choose hostel or block</option>
            {campusBlocks.map((block) => (
              <option key={block} value={block}>
                {campusBlockLabels[block]}
              </option>
            ))}
          </select>
          {blockError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {blockError}
            </p>
          )}
        </div>
      )}

      {value.type === 'OFF_CAMPUS' && (
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-location`}>Area or hostel name</Label>
          <Input
            id={`${idPrefix}-location`}
            value={value.offCampusLocation}
            onChange={(event) =>
              onChange({ ...value, offCampusLocation: event.target.value })
            }
            placeholder="e.g. Magomeni, Kinondoni"
            aria-invalid={Boolean(locationError)}
          />
          {locationError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {locationError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function buildResidencyPayload(value: ResidencyFormValue) {
  if (value.type === 'IN_CAMPUS' && value.campusBlock) {
    return { type: 'IN_CAMPUS' as const, campusBlock: value.campusBlock };
  }
  if (value.type === 'OFF_CAMPUS') {
    const offCampusLocation = value.offCampusLocation.trim();
    if (offCampusLocation.length >= 2) {
      return { type: 'OFF_CAMPUS' as const, offCampusLocation };
    }
  }
  return null;
}

export function validateResidencyForm(value: ResidencyFormValue): {
  blockError?: string;
  locationError?: string;
  typeError?: string;
} {
  if (!value.type) {
    return { typeError: 'Choose whether you stay on campus or off campus.' };
  }
  if (value.type === 'IN_CAMPUS' && !value.campusBlock) {
    return { blockError: 'Choose your hostel or block.' };
  }
  if (value.type === 'OFF_CAMPUS') {
    const trimmed = value.offCampusLocation.trim();
    if (trimmed.length < 2) {
      return {
        locationError: 'Enter where you stay (for example Magomeni or Kinondoni).',
      };
    }
  }
  return {};
}