import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { AlertCircle, ArrowRight, Download, Eye, FolderOpen, Sparkles, Tv } from 'lucide-react';
import { ComparisonCard } from '@/features/dashboard/ComparisonCard';
import { OutliersCard } from '@/features/dashboard/OutliersCard';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Select } from '@/components/ui/Select';
import { DesktopBadge, useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  FormatDonutChart,
  ReadinessHealthChart,
  StageBreakdownChart,
  TimelineBarChart,
  TopViewsChart,
  type DrillSelection,
} from '@/features/dashboard/DashboardCharts';
import { DrillDownDrawer } from '@/features/dashboard/DrillDownDrawer';
import { ItemEditDrawer } from '@/features/items/ItemEditDrawer';
import { analyzeHashtagPurity, computeLikeRatePct, computeTopKeywords } from '@/lib/insights';
import type { ContentKind, DiscoveredItem } from '@/lib/schemas';

const RANGE_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
  { value: 'all', label: 'All time' },
];

type ScopeMode = 'owned' | 'watchlist' | 'all';

export function DashboardPage() {
  const { scan, busy, error, inTauri, webFsSupported, clearError, connectFolder, createSample } = useWorkspace();
  const { openDesktopOnly } = useDesktopOnly();
  const canConnect = inTauri || webFsSupported;
  const [scope, setScope] = useState<ScopeMode>('owned');
  const [range, setRange] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<'all' | ContentKind>('all');
  const [drill, setDrill] = useState<DrillSelection | null>(null);
  const [editingItem, setEditingItem] = useState<DiscoveredItem | null>(null);

  const rangeDays = range === 'all' ? null : Number(range);

  const availableChannels = useMemo(() => {
    const owned = scan?.channels ?? [];
    const watch = scan?.watchlistChannels ?? [];
    if (scope === 'owned') return owned;
    if (scope === 'watchlist') return watch;
    return [...owned, ...watch];
  }, [scan, scope]);

  const filtered = useMemo(() => {
    const ownedItems = (scan?.items ?? []).filter((it) => !it.meta.archived);
    const watchItems = scan?.watchlistItems ?? [];
    const pool = scope === 'owned' ? ownedItems : scope === 'watchlist' ? watchItems : [...ownedItems, ...watchItems];
    const cutoff = rangeDays !== null ? new Date(Date.now() - rangeDays * 86_400_000).toISOString().slice(0, 10) : null;
    return pool.filter((it) => {
      if (channelFilter !== 'all' && it.channelSlug !== channelFilter) return false;
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (cutoff && it.meta.scheduledFor && it.meta.scheduledFor < cutoff) return false;
      return true;
    });
  }, [scan, scope, channelFilter, kindFilter, rangeDays]);

  const purity = useMemo(() => analyzeHashtagPurity(filtered), [filtered]);
  const likeRate = useMemo(() => computeLikeRatePct(filtered), [filtered]);
  const topKeywords = useMemo(() => computeTopKeywords(filtered, 8), [filtered]);
  const totalViews = filtered.reduce((s, i) => s + (i.meta.viewCount ?? 0), 0);
  const avgDuration = useMemo(() => {
    const withDur = filtered.filter((i) => typeof i.meta.durationSeconds === 'number' && i.meta.durationSeconds > 0);
    if (withDur.length === 0) return null;
    return Math.round(withDur.reduce((s, i) => s + (i.meta.durationSeconds ?? 0), 0) / withDur.length);
  }, [filtered]);

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-[1440px] mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track your own channels and competitors. Click any chart bar, slice, or keyword to inspect matching videos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tooltip content="Open Kanban board, List view & Calendar" side="bottom">
            <Link
              to="/content"
              className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5"
            >
              Content Board <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Tooltip>
          <Tooltip content={canConnect ? 'Choose which folder on your PC or cloud drive to load' : 'Desktop App required on this browser to connect local folders'} side="bottom">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!canConnect) {
                  openDesktopOnly(
                    'Connect Local Folder',
                    'This browser does not support direct local folder editing. Use Chrome/Edge/Brave on desktop or download the free ChannelDesk Windows Desktop App.',
                  );
                  return;
                }
                void connectFolder();
              }}
              className={`h-8 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${!canConnect ? 'opacity-60' : ''}`}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" /> {scan ? 'Switch Folder' : 'Connect Folder'}
              {!canConnect && <DesktopBadge />}
            </button>
          </Tooltip>
        </div>
      </header>

      {!inTauri && (
        <div className="rounded-lg border border-border bg-secondary/60 px-4 py-2.5 text-xs text-foreground flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-muted-foreground" />
            <span>
              <strong>Web version:</strong>{' '}
              {webFsSupported
                ? 'Click Connect Folder to edit a local or Google Drive folder right in Chrome/Edge.'
                : 'Charts, tools, themes, and exports work here. Use Chrome/Edge or the Desktop App to edit local folders.'}
            </span>
          </span>
          <a
            href="https://github.com/arnav-1124/channel-desk/releases/latest"
            target="_blank"
            rel="noreferrer"
            className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 shrink-0 hover:opacity-90"
          >
            <Download className="w-3 h-3" /> Desktop App
          </a>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs text-destructive flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={clearError} className="text-[0.6875rem] underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {!scan ? (
        <div className="rounded-xl border border-dashed border-border bg-card/82 p-12 text-center space-y-3">
          <p className="text-sm font-medium text-foreground">No folder connected yet</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Connect any folder on your computer or cloud drive to see KPIs, graphs, and competitor signals.
          </p>
        </div>
      ) : scan.channels.length === 0 && (scan.watchlistChannels?.length ?? 0) === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-3">
          <p className="text-sm font-medium text-foreground">Folder connected. Add your first channel.</p>
          <div className="flex items-center justify-center gap-2">
            <Link to="/channels" className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-medium inline-flex items-center gap-1.5">
              Go to Channels
            </Link>
            <button type="button" disabled={busy} onClick={() => void createSample()} className="h-8 px-3.5 rounded-md border border-border bg-card text-xs hover:bg-accent inline-flex items-center gap-1.5 cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" /> Try Sample Channel
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Scope Switcher + Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-border bg-card p-0.5 gap-0.5">
              {([
                ['owned', 'My Channels', Tv],
                ['watchlist', 'Watchlist', Eye],
                ['all', 'Compare All', Sparkles],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setScope(id);
                    setChannelFilter('all');
                  }}
                  className={`h-7 px-2.5 rounded-sm text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    scope === id ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>

            <Select ariaLabel="Filter date range" value={range} onValueChange={setRange} options={RANGE_OPTIONS} />
            <Select
              ariaLabel="Filter by channel"
              value={channelFilter}
              onValueChange={setChannelFilter}
              options={[{ value: 'all', label: 'All Selected Channels' }, ...availableChannels.map((c) => ({ value: c.slug, label: c.name }))]}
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
            <span className="ml-auto text-[0.6875rem] text-muted-foreground">
              <strong className="text-foreground tabular-nums">{filtered.length}</strong> items
            </span>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <KpiCard label="Channels" value={String(availableChannels.length)} />
            <KpiCard label="Items Analyzed" value={String(filtered.length)} />
            <KpiCard label="Imported Views" value={totalViews > 0 ? totalViews.toLocaleString() : '—'} />
            <KpiCard label="Avg Like Rate" value={likeRate !== null ? `${likeRate.toFixed(2)}%` : '—'} />
            <KpiCard label="Avg Length" value={avgDuration !== null ? `${avgDuration}s` : '—'} />
            <KpiCard label="Hashtag Purity" value={`${purity.score}/100`} sub={purity.label} />
          </div>

          {/* Signal Warning Banner (inspired by @hiitsjoy teardown!) */}
          {purity.warning && (
            <div className="rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs text-foreground flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-muted-foreground" />
              <span><strong>Topic Focus Alert:</strong> {purity.warning}</span>
            </div>
          )}

          {/* Smooth Interactive Recharts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-4">
            <TimelineBarChart items={filtered} rangeDays={rangeDays} onDrill={setDrill} />
            <FormatDonutChart items={filtered} onDrill={setDrill} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {scope === 'watchlist' || totalViews > 0 ? (
              <TopViewsChart items={filtered} onDrill={setDrill} />
            ) : (
              <StageBreakdownChart items={filtered} onDrill={setDrill} />
            )}
            <ReadinessHealthChart items={filtered} onDrill={setDrill} />
          </div>

          {/* Side-by-side benchmark when comparing own vs watchlist */}
          {scope === 'all' && (
            <ComparisonCard
              ownedItems={(scan.items ?? []).filter((it) => !it.meta.archived)}
              watchlistItems={scan.watchlistItems ?? []}
            />
          )}

          {/* Outlier Video Finder (2x / 3x / 5x vs channel median views) */}
          <OutliersCard
            items={filtered}
            onSelectItem={(it) => {
              if (scope === 'owned') setEditingItem(it);
              else if (it.meta.publishedUrl) window.open(it.meta.publishedUrl, '_blank', 'noreferrer');
            }}
          />

          {/* Winning Title Keywords */}
          {topKeywords.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Most-Used Title Words</h2>
                <p className="text-[0.6875rem] text-muted-foreground">Click any word to inspect every video using it</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {topKeywords.map((kw) => (
                  <Tooltip key={kw.word} content={`Appears in ${kw.count} title(s). Click to view.`} side="top">
                    <button
                      type="button"
                      onClick={() => setDrill({ title: `Titles containing "${kw.word}"`, subtitle: `${kw.count} item(s)`, items: kw.items })}
                      className="h-7 px-2.5 rounded-md border border-border bg-background hover:bg-accent text-xs text-foreground inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>{kw.word}</span>
                      <span className="font-mono text-[0.625rem] text-muted-foreground tabular-nums">{kw.count}</span>
                    </button>
                  </Tooltip>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <DrillDownDrawer
        selection={drill}
        onClose={() => setDrill(null)}
        onOpenItem={scope === 'owned' ? (it) => setEditingItem(it) : undefined}
      />
      <ItemEditDrawer item={editingItem} onClose={() => setEditingItem(null)} />
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/86 px-3.5 py-2.5">
      <div className="text-[0.625rem] text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className="flex items-baseline gap-2 mt-0.5">
        <span className="text-xl font-semibold text-foreground tabular-nums">{value}</span>
        {sub && <span className="text-[0.65625rem] text-muted-foreground">{sub}</span>}
      </div>
    </div>
  );
}
