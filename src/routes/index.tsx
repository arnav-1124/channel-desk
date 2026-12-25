import { useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AlertCircle, ArrowRight, FolderOpen, Sparkles } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Select } from '@/components/ui/Select';
import {
  FormatDonutChart,
  ReadinessHealthChart,
  StageBreakdownChart,
  TimelineBarChart,
} from '@/features/dashboard/DashboardCharts';
import type { ContentKind } from '@/lib/schemas';

export const Route = createFileRoute('/')({
  component: DashboardPage,
});

const RANGE_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
];

function DashboardPage() {
  const { scan, busy, error, inTauri, clearError, connectFolder, createSample } = useWorkspace();
  const [range, setRange] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<'all' | ContentKind>('all');

  const rangeDays = range === 'all' ? null : Number(range);

  const filtered = useMemo(() => {
    const items = (scan?.items ?? []).filter((it) => !it.meta.archived);
    const cutoff =
      rangeDays !== null
        ? new Date(Date.now() - rangeDays * 86_400_000).toISOString().slice(0, 10)
        : null;
    return items.filter((it) => {
      if (channelFilter !== 'all' && it.channelSlug !== channelFilter) return false;
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (cutoff && it.meta.scheduledFor && it.meta.scheduledFor < cutoff) return false;
      return true;
    });
  }, [scan, channelFilter, kindFilter, rangeDays]);

  const today = new Date().toISOString().slice(0, 10);
  const kpis = useMemo(() => {
    const totalViews = filtered.reduce((s, i) => s + (i.meta.viewCount ?? 0), 0);
    return {
      channels: scan?.channels.length ?? 0,
      watchlist: scan?.watchlistChannels?.length ?? 0,
      total: filtered.length,
      ready: filtered.filter((i) => i.meta.status === 'ready').length,
      published: filtered.filter((i) => i.meta.status === 'published').length,
      overdue: filtered.filter((i) => i.meta.scheduledFor && i.meta.scheduledFor < today && i.meta.status !== 'published').length,
      openNotes: filtered.reduce((s, i) => s + i.unresolvedNotes, 0),
      totalViews,
    };
  }, [scan, filtered, today]);

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Track your own channels, upload pace, and readiness at a glance. Competitor channels in your Watchlist stay separate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/content"
            className="h-8 px-3 rounded-md border border-white/[0.12] bg-elevated hover:bg-white/[0.08] text-xs font-medium text-white inline-flex items-center gap-1.5"
          >
            Open Content Board <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={() => void connectFolder()}
            className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <FolderOpen className="w-3.5 h-3.5" /> {scan ? 'Switch Folder' : 'Connect Folder'}
          </button>
        </div>
      </header>

      {!inTauri && (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Web preview mode:</strong> Charts, board, edit panel, tools, and exports work in the browser. Live folder sync and YouTube channel importing require the <strong>Desktop App</strong>.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={clearError} className="text-[11px] underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {!scan ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-surface p-12 text-center space-y-3">
          <p className="text-sm font-medium text-ink-primary">No folder connected yet</p>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Connect any folder on your computer or cloud drive to see your channel KPIs and graphs.
          </p>
        </div>
      ) : scan.channels.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-surface p-10 text-center space-y-3">
          <p className="text-sm font-medium">Folder connected — add your first channel</p>
          <p className="text-xs text-ink-muted">Import your real YouTube channel on the Channels page or try a sample channel first.</p>
          <div className="flex items-center justify-center gap-2">
            <Link to="/channels" className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium hover:bg-white/90 inline-flex items-center gap-1.5">
              Go to Channels
            </Link>
            <button type="button" disabled={busy} onClick={() => void createSample()} className="h-8 px-3.5 rounded-md border border-white/[0.1] bg-elevated text-xs hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Try Sample Channel
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <Select
              ariaLabel="Filter date range"
              value={range}
              onValueChange={setRange}
              options={RANGE_OPTIONS}
            />
            <Select
              ariaLabel="Filter by channel"
              value={channelFilter}
              onValueChange={setChannelFilter}
              options={[
                { value: 'all', label: 'All My Channels' },
                ...scan.channels.map((c) => ({ value: c.slug, label: c.name })),
              ]}
            />
            <Select
              ariaLabel="Filter by format"
              value={kindFilter}
              onValueChange={(v) => setKindFilter(v as 'all' | ContentKind)}
              options={[
                { value: 'all', label: 'All Formats' },
                { value: 'video', label: 'Videos' },
                { value: 'short', label: 'Shorts' },
                { value: 'post', label: 'Posts' },
              ]}
            />
            <span className="ml-auto text-[11px] text-ink-muted">
              Showing <strong className="text-white tabular-nums">{filtered.length}</strong> items
            </span>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <KpiCard label="My Channels" value={String(kpis.channels)} />
            <KpiCard label="Watchlist" value={String(kpis.watchlist)} accent="text-sky-300" />
            <KpiCard label="Published" value={String(kpis.published)} />
            <KpiCard label="Ready to Upload" value={String(kpis.ready)} accent="text-emerald-400" />
            <KpiCard label="Overdue" value={String(kpis.overdue)} accent={kpis.overdue > 0 ? 'text-red-400' : undefined} />
            <KpiCard
              label={kpis.totalViews > 0 ? 'Imported Views' : 'Open Notes'}
              value={kpis.totalViews > 0 ? kpis.totalViews.toLocaleString() : String(kpis.openNotes)}
              accent={kpis.totalViews > 0 ? 'text-emerald-300' : kpis.openNotes > 0 ? 'text-amber-300' : undefined}
            />
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-4">
            <TimelineBarChart items={filtered} rangeDays={rangeDays} />
            <FormatDonutChart items={filtered} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <StageBreakdownChart items={filtered} />
            <ReadinessHealthChart items={filtered} />
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-lg border border-white/[0.08] bg-surface px-3.5 py-2.5">
      <div className="text-[10px] text-ink-muted uppercase tracking-wider">{label}</div>
      <div className={`text-xl font-semibold mt-0.5 tabular-nums ${accent ?? 'text-ink-primary'}`}>{value}</div>
    </div>
  );
}
