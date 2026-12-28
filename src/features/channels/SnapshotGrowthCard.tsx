import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { CalendarClock, TrendingUp } from 'lucide-react';
import { computeSnapshotDeltas, computeUploadCadence } from '@/lib/researchInsights';
import type { ChannelStatsSnapshot, DiscoveredItem } from '@/lib/schemas';

function fmtSigned(n: number): string {
  const prefix = n > 0 ? '+' : '';
  return `${prefix}${n.toLocaleString()}`;
}

export function SnapshotGrowthCard({
  history,
  items,
}: {
  history: ChannelStatsSnapshot[];
  items: DiscoveredItem[];
}) {
  const report = useMemo(() => computeSnapshotDeltas(history), [history]);
  const cadence = useMemo(() => computeUploadCadence(items), [items]);
  const chartData = useMemo(
    () =>
      report.series.slice(-12).map((s) => ({
        date: s.date.slice(5),
        subs: s.subscriberCount ?? null,
        items: s.itemsCount,
      })),
    [report.series],
  );
  const hasSubSeries = chartData.filter((d) => typeof d.subs === 'number').length >= 2;

  if (history.length === 0 && cadence.datedCount === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium text-foreground">
          <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Tracked Growth &amp; Upload Pace</span>
          {history.length > 0 && (
            <span className="text-[0.65625rem] text-muted-foreground font-mono">
              ({history.length} snapshot{history.length === 1 ? '' : 's'})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[0.6875rem]">
          {cadence.uploadsPerWeek !== null && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-background text-foreground font-mono">
              <CalendarClock className="w-3 h-3 text-sky-500 shrink-0" />
              {cadence.uploadsPerWeek}/wk
            </span>
          )}
          {cadence.daysSinceLatest !== null && (
            <span className="px-2 py-0.5 rounded-md border border-border bg-background text-muted-foreground">
              Last upload: <strong className="text-foreground">{cadence.daysSinceLatest === 0 ? 'Today' : `${cadence.daysSinceLatest}d ago`}</strong>
            </span>
          )}
        </div>
      </div>

      {report.series.length >= 2 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Subscriber Delta</div>
            <div className="text-sm font-semibold font-mono text-foreground mt-0.5 tabular-nums">
              {report.totalSubDelta !== null ? fmtSigned(report.totalSubDelta) : '—'}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Avg Subs / Day</div>
            <div className="text-sm font-semibold font-mono text-foreground mt-0.5 tabular-nums">
              {report.subsPerDay !== null ? fmtSigned(Math.round(report.subsPerDay)) : '—'}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-3 py-2">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Items Delta ({report.daysSpan}d)</div>
            <div className="text-sm font-semibold font-mono text-foreground mt-0.5 tabular-nums">
              {report.totalItemsDelta !== null ? fmtSigned(report.totalItemsDelta) : '—'}
            </div>
          </div>
        </div>
      )}

      {hasSubSeries && (
        <div className="h-[150px] w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
              <RTooltip
                contentStyle={{
                  backgroundColor: 'var(--popover)',
                  borderColor: 'var(--border)',
                  color: 'var(--popover-foreground)',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.75rem',
                }}
              />
              <Bar dataKey="subs" name="Subscribers" fill="var(--chart-1)" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {history.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {report.series.slice(-8).map((snap) => (
            <div key={snap.date} className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-[0.6875rem] flex items-center gap-1.5">
              <span className="font-mono text-muted-foreground">{snap.date}</span>
              <span className="text-border">·</span>
              <span className="text-foreground">{snap.subscriberText ?? `${snap.itemsCount} items`}</span>
              {snap.subDelta !== null && snap.subDelta !== 0 && (
                <span className={`font-mono text-[0.625rem] ${snap.subDelta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                  ({fmtSigned(snap.subDelta)})
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
