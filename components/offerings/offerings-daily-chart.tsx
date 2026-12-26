'use client';

import { useId, useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, XAxis, YAxis } from 'recharts';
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
  filterOfferingSeriesByRange,
  getOfferingChartRangeLabel,
  OFFERING_CHART_RANGE_OPTIONS,
  type OfferingChartRange,
} from '@/lib/offerings-chart-range';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { offeringDayTotal, type OfferingSeriesPoint } from '@/lib/api/offerings';
import { cn } from '@/lib/utils';

const chartConfig = {
  amountTzs: {
    label: 'General',
    color: 'oklch(0.68 0.14 75)',
  },
  secretAmountTzs: {
    label: 'Secret',
    color: 'oklch(0.52 0.09 250)',
  },
} satisfies ChartConfig;

type ChartRow = {
  offeredOn: string;
  dateLabel: string;
  amountTzs: number;
  secretAmountTzs: number;
  totalTzs: number;
};

function formatOfferedOnLong(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function formatOfferedOnShort(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function formatTzs(amount: number): string {
  return `${amount.toLocaleString('en-TZ')} TZS`;
}

function formatAxisTzs(value: number): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  if (n >= 1_000_000) {
    const millions = n / 1_000_000;
    return millions % 1 === 0 ? `${millions}M` : `${millions.toFixed(1)}M`;
  }
  if (n >= 1_000) {
    const thousands = n / 1_000;
    return thousands % 1 === 0 ? `${thousands}k` : `${thousands.toFixed(1)}k`;
  }
  return String(n);
}

function buildChartRows(points: OfferingSeriesPoint[]): ChartRow[] {
  return points.map((point) => ({
    offeredOn: point.offeredOn,
    dateLabel: formatOfferedOnShort(point.offeredOn),
    amountTzs: point.amountTzs,
    secretAmountTzs: point.secretAmountTzs,
    totalTzs: offeringDayTotal(point),
  }));
}

function yAxisTop(maxValue: number): number {
  if (maxValue <= 0) return 10_000;
  const magnitude = 10 ** Math.floor(Math.log10(maxValue));
  const step = magnitude >= 10_000 ? 10_000 : magnitude >= 1_000 ? 5_000 : 1_000;
  return Math.ceil(maxValue / step) * step;
}

export function OfferingsDailyChart({
  points,
  isLoading,
  emptyLabel = 'No offerings to chart yet. Add a daily total to see it here.',
}: {
  points: OfferingSeriesPoint[];
  isLoading: boolean;
  emptyLabel?: string;
}) {
  const [range, setRange] = useState<OfferingChartRange>('365d');

  const filteredPoints = useMemo(
    () => filterOfferingSeriesByRange(points, range),
    [points, range],
  );

  const data = useMemo(() => buildChartRows(filteredPoints), [filteredPoints]);
  const maxAmount = useMemo(
    () => data.reduce((max, row) => Math.max(max, row.totalTzs), 0),
    [data],
  );
  const yTop = yAxisTop(maxAmount);
  const dayCount = data.length;
  const generalGradientId = useId().replace(/:/g, '');
  const secretGradientId = useId().replace(/:/g, '');

  return (
    <Card className={cn(dashboardCardClassName, 'overflow-hidden')}>
      <CardHeader className="gap-2 border-b border-border/60 pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="grid gap-1">
            <CardTitle className="text-lg font-semibold tracking-normal normal-case">
              Daily amounts
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              General and secret offering totals in TZS (stacked by day). The day
              height is the combined total.
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-3 sm:items-end">
            <div className="flex flex-col gap-1.5 sm:items-end">
              <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Time frame
              </span>
              <Select
                value={range}
                onValueChange={(value) => setRange(value as OfferingChartRange)}
              >
                <SelectTrigger
                  className="w-full min-w-38 sm:w-42"
                  aria-label="Chart time frame"
                >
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
            {!isLoading && points.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                <span className="text-2xl font-semibold tabular-nums text-foreground">
                  {dayCount}
                </span>{' '}
                {dayCount === 1 ? 'day' : 'days'} in {getOfferingChartRangeLabel(range).toLowerCase()}
              </p>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading chart…</p>
        ) : points.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyLabel}</p>
        ) : dayCount === 0 ? (
          <p className="text-sm text-muted-foreground">
            No offerings in the selected time frame. Try a longer period or add a
            daily total.
          </p>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-[2.4/1] h-[min(18rem,45vh)] w-full"
          >
            <ComposedChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id={generalGradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-amountTzs)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-amountTzs)"
                    stopOpacity={0.04}
                  />
                </linearGradient>
                <linearGradient id={secretGradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-secretAmountTzs)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-secretAmountTzs)"
                    stopOpacity={0.04}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis
                dataKey="dateLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                minTickGap={28}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={44}
                tickMargin={8}
                allowDecimals={false}
                domain={[0, yTop]}
                tickFormatter={formatAxisTzs}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as ChartRow | undefined;
                      return row ? formatOfferedOnLong(row.offeredOn) : '';
                    }}
                    formatter={(value, name) => {
                      const label =
                        name === 'amountTzs'
                          ? 'General'
                          : name === 'secretAmountTzs'
                            ? 'Secret'
                            : String(name);
                      return [`${label}: ${formatTzs(Number(value))}`, ''];
                    }}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="amountTzs"
                name="amountTzs"
                stackId="daily"
                stroke="var(--color-amountTzs)"
                strokeWidth={2}
                fill={`url(#${generalGradientId})`}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="secretAmountTzs"
                name="secretAmountTzs"
                stackId="daily"
                stroke="var(--color-secretAmountTzs)"
                strokeWidth={2}
                fill={`url(#${secretGradientId})`}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}