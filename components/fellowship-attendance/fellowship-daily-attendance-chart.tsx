'use client';

import { useId, useMemo, useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type { FellowshipAttendanceSeriesPoint } from '@/lib/api/fellowship-attendance';
import {
  filterOfferingSeriesByRange,
  getOfferingChartRangeLabel,
  OFFERING_CHART_RANGE_OPTIONS,
  type OfferingChartRange,
} from '@/lib/offerings-chart-range';

const chartConfig = {
  menCount: {
    label: 'Men',
    color: 'oklch(0.58 0.19 264)',
  },
  womenCount: {
    label: 'Women',
    color: 'oklch(0.68 0.14 75)',
  },
  totalCount: {
    label: 'Total trend',
    color: 'oklch(0.42 0.03 260)',
  },
} satisfies ChartConfig;

type ChartRow = {
  heldOn: string;
  dateLabel: string;
  menCount: number;
  womenCount: number;
  totalCount: number;
};

function formatHeldOnShort(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function formatHeldOnLong(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function pointsToOfferingFilter(
  points: FellowshipAttendanceSeriesPoint[],
): { offeredOn: string; amountTzs: number; secretAmountTzs: number }[] {
  return points.map((point) => ({
    offeredOn: point.heldOn,
    amountTzs: point.attendeeCount,
    secretAmountTzs: 0,
  }));
}

function buildChartRows(points: FellowshipAttendanceSeriesPoint[]): ChartRow[] {
  return [...points]
    .sort((a, b) => a.heldOn.localeCompare(b.heldOn))
    .map((point) => ({
      heldOn: point.heldOn,
      dateLabel: formatHeldOnShort(point.heldOn),
      menCount: point.menCount,
      womenCount: point.womenCount,
      totalCount: point.attendeeCount,
    }));
}

function yAxisTop(maxValue: number): number {
  if (maxValue <= 0) return 20;
  return Math.ceil(maxValue / 5) * 5 + 5;
}

function formatTooltipSeries(name: string): string {
  if (name === 'menCount') return 'Men';
  if (name === 'womenCount') return 'Women';
  if (name === 'totalCount') return 'Total';
  return name;
}

export function FellowshipDailyAttendanceChart({
  points,
  isLoading,
}: {
  points: FellowshipAttendanceSeriesPoint[];
  isLoading: boolean;
}) {
  const [range, setRange] = useState<OfferingChartRange>('90d');
  const selectId = useId();

  const filteredPoints = useMemo(() => {
    const asOfferings = pointsToOfferingFilter(points);
    const filtered = filterOfferingSeriesByRange(asOfferings, range);
    const dates = new Set(filtered.map((p) => p.offeredOn));
    return points.filter((p) => dates.has(p.heldOn));
  }, [points, range]);

  const data = useMemo(() => buildChartRows(filteredPoints), [filteredPoints]);
  const maxCount = useMemo(() => {
    let max = 0;
    for (const row of data) {
      max = Math.max(max, row.menCount, row.womenCount, row.totalCount);
    }
    return max;
  }, [data]);

  return (
    <Card className={dashboardCardClassName}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Daily service attendance</CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            Bars compare men and women; the line tracks total turnout over time
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-muted-foreground text-sm" htmlFor={selectId}>
            Range
          </label>
          <Select value={range} onValueChange={(value) => setRange(value as OfferingChartRange)}>
            <SelectTrigger id={selectId} className="w-30" aria-label="Chart time frame">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {OFFERING_CHART_RANGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading chart…</p>
        ) : data.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No daily counts yet. Record attendance to see the comparison chart.
          </p>
        ) : (
          <>
            <p className="text-muted-foreground mb-3 text-xs">
              {data.length} {data.length === 1 ? 'day' : 'days'} in{' '}
              {getOfferingChartRangeLabel(range).toLowerCase()}
            </p>
            <ChartContainer config={chartConfig} className="aspect-2/1 w-full min-h-65">
              <ComposedChart data={data} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  allowDecimals={false}
                  domain={[0, yAxisTop(maxCount)]}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) => {
                        const row = payload?.[0]?.payload as ChartRow | undefined;
                        return row ? formatHeldOnLong(row.heldOn) : '';
                      }}
                      formatter={(value, name) => (
                        <span className="font-mono font-medium">
                          {Number(value).toLocaleString('en-TZ')}{' '}
                          {formatTooltipSeries(String(name))}
                        </span>
                      )}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="menCount"
                  fill="var(--color-menCount)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="womenCount"
                  fill="var(--color-womenCount)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Line
                  type="monotone"
                  dataKey="totalCount"
                  name="totalCount"
                  stroke="var(--color-totalCount)"
                  strokeWidth={2.5}
                  dot={{
                    r: 4,
                    fill: 'var(--color-totalCount)',
                    stroke: 'var(--card)',
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 6,
                    fill: 'var(--color-totalCount)',
                    stroke: 'var(--card)',
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ChartContainer>
          </>
        )}
      </CardContent>
    </Card>
  );
}