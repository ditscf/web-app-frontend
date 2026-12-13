import type { OfferingSeriesPoint } from '@/lib/api/offerings';

export type OfferingChartRange = '7d' | '30d' | '90d' | '180d' | '365d';

export const OFFERING_CHART_RANGE_OPTIONS: {
  value: OfferingChartRange;
  label: string;
  days: number;
}[] = [
  { value: '7d', label: 'Weekly', days: 7 },
  { value: '30d', label: 'Monthly', days: 30 },
  { value: '90d', label: '3 months', days: 90 },
  { value: '180d', label: '6 months', days: 180 },
  { value: '365d', label: '1 year', days: 365 },
];

function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addUtcDays(isoDate: string, dayOffset: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date.toISOString().slice(0, 10);
}

/** Inclusive rolling window ending on today (UTC). */
export function filterOfferingSeriesByRange(
  points: OfferingSeriesPoint[],
  range: OfferingChartRange,
  endIso: string = utcTodayIso(),
): OfferingSeriesPoint[] {
  const days =
    OFFERING_CHART_RANGE_OPTIONS.find((option) => option.value === range)?.days ??
    365;
  const startIso = addUtcDays(endIso, -(days - 1));
  return points.filter(
    (point) => point.offeredOn >= startIso && point.offeredOn <= endIso,
  );
}

export function getOfferingChartRangeLabel(range: OfferingChartRange): string {
  return (
    OFFERING_CHART_RANGE_OPTIONS.find((option) => option.value === range)
      ?.label ?? '1 year'
  );
}