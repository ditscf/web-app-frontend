'use client';

import { useId, useMemo } from 'react';
import { Area, CartesianGrid, ComposedChart, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { dashboardCardClassName } from '@/components/dashboard/dashboard-page';
import type { MemberDirectorySummary } from '@/lib/api/members';
import type { StudyClass } from '@/lib/onboarding-options';
import { cn } from '@/lib/utils';

const Y_TICK_STEP = 5;

const SERIES: {
  key: string;
  studyClass: StudyClass;
}[] = [
  { key: 'ordinaryDiploma', studyClass: 'Ordinary Diploma' },
  { key: 'bachelorsDegree', studyClass: "Bachelor's Degree" },
  { key: 'mastersDegree', studyClass: "Master's Degree" },
];

/** Distinct hues so the three lines read clearly on the dashboard theme. */
const chartConfig = {
  ordinaryDiploma: {
    label: 'Ordinary Diploma',
    color: 'oklch(0.72 0.17 145)',
  },
  bachelorsDegree: {
    label: "Bachelor's Degree",
    color: 'oklch(0.58 0.19 264)',
  },
  mastersDegree: {
    label: "Master's Degree",
    color: 'oklch(0.7 0.18 55)',
  },
} satisfies ChartConfig;

type ChartRow = {
  yearOfStudy: string;
  ordinaryDiploma: number;
  bachelorsDegree: number;
  mastersDegree: number;
};

function yearSortKey(yearOfStudy: string): number {
  const match = /^(\d{4})\//.exec(yearOfStudy.trim());
  if (match) return Number(match[1]);
  return Number.POSITIVE_INFINITY;
}

function sortYears(years: string[]): string[] {
  return [...years].sort((a, b) => {
    const keyA = yearSortKey(a);
    const keyB = yearSortKey(b);
    if (keyA !== keyB) return keyA - keyB;
    return a.localeCompare(b);
  });
}

function buildLineChartData(summary: MemberDirectorySummary | null): ChartRow[] {
  const countByKey = new Map<string, number>();
  const yearSet = new Set<string>();

  for (const cell of summary?.byYearAndClass ?? []) {
    countByKey.set(`${cell.yearOfStudy}\0${cell.studyClass}`, cell.count);
    yearSet.add(cell.yearOfStudy);
  }

  const years = sortYears([...yearSet]);

  return years.map((yearOfStudy) => {
    const row: ChartRow = {
      yearOfStudy,
      ordinaryDiploma: 0,
      bachelorsDegree: 0,
      mastersDegree: 0,
    };
    for (const series of SERIES) {
      const count =
        countByKey.get(`${yearOfStudy}\0${series.studyClass}`) ?? 0;
      row[series.key as keyof Omit<ChartRow, 'yearOfStudy'>] = count;
    }
    return row;
  });
}

function yAxisTop(maxValue: number): number {
  if (maxValue <= 0) return Y_TICK_STEP;
  return Math.ceil(maxValue / Y_TICK_STEP) * Y_TICK_STEP;
}

function yAxisTicks(top: number): number[] {
  const ticks: number[] = [];
  for (let value = 0; value <= top; value += Y_TICK_STEP) {
    ticks.push(value);
  }
  return ticks;
}

export function MemberDirectoryClassChart({
  summary,
  isLoading,
}: {
  summary: MemberDirectorySummary | null;
  isLoading: boolean;
}) {
  const total = summary?.total ?? 0;
  const data = useMemo(() => buildLineChartData(summary), [summary]);

  const maxSeriesValue = useMemo(() => {
    let max = 0;
    for (const row of data) {
      for (const series of SERIES) {
        const value = row[series.key as keyof Omit<ChartRow, 'yearOfStudy'>];
        if (value > max) max = value;
      }
    }
    return max;
  }, [data]);

  const yTop = yAxisTop(maxSeriesValue);
  const yTicks = yAxisTicks(yTop);
  const gradientPrefix = useId().replace(/:/g, '');

  return (
    <Card className={cn(dashboardCardClassName, 'overflow-hidden')}>
      <CardHeader className="gap-2 border-b border-border/60 pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="grid gap-1">
            <CardTitle className="text-lg font-semibold tracking-normal normal-case">
              Members by intake year and class
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              One line per study class. Horizontal axis is intake year; vertical axis is member
              count.
            </p>
          </div>
          {!isLoading ? (
            <p className="text-sm text-muted-foreground">
              <span className="text-2xl font-semibold tabular-nums text-foreground">{total}</span>
              {' '}
              {total === 1 ? 'member' : 'members'} matching filters
            </p>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading chart…</p>
        ) : total === 0 ? (
          <p className="text-sm text-muted-foreground">No members match the current filters.</p>
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No year-of-study data to chart.</p>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-[2.2/1] h-[min(18rem,45vh)] w-full"
          >
            <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                {SERIES.map((series) => (
                  <linearGradient
                    key={series.key}
                    id={`${gradientPrefix}-${series.key}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={`var(--color-${series.key})`}
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="100%"
                      stopColor={`var(--color-${series.key})`}
                      stopOpacity={0.04}
                    />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis
                dataKey="yearOfStudy"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={36}
                tickMargin={8}
                allowDecimals={false}
                domain={[0, yTop]}
                ticks={yTicks}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              {SERIES.map((series) => (
                <Area
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.key}
                  stroke={`var(--color-${series.key})`}
                  strokeWidth={2.5}
                  fill={`url(#${gradientPrefix}-${series.key})`}
                  dot={{
                    r: 4,
                    fill: `var(--color-${series.key})`,
                    stroke: 'var(--card)',
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 6,
                    fill: `var(--color-${series.key})`,
                    stroke: 'var(--card)',
                    strokeWidth: 2,
                  }}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
            </ComposedChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}