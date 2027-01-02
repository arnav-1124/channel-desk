import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Flame,
  FolderOpen,
  Plus,
  RefreshCw,
  Tv,
} from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Slider } from '@/components/ui/Slider';
import { getAppVersion } from '@/lib/appUpdater';
import { TOOL_CATALOG } from '@/lib/toolCatalog';

type Scope = 'owned' | 'watchlist' | 'all';

const SCOPE_DATA: Record<
  Scope,
  {
    kpis: Array<{ label: string; value: string; sub?: string }>;
    timeline: Array<{ m: string; c: number }>;
    mix: Array<{ name: string; value: number; fill: string }>;
    dated: string;
  }
> = {
  owned: {
    kpis: [
      { label: 'Channels', value: '2' },
      { label: 'Items', value: '49' },
      { label: 'Views', value: '1.84M' },
      { label: 'Like Rate', value: '4.6%' },
      { label: 'Avg Length', value: '42s' },
      { label: 'Purity', value: '94/100', sub: 'Clean' },
    ],
    timeline: [
      { m: 'Jul', c: 4 }, { m: 'Aug', c: 7 }, { m: 'Sep', c: 6 },
      { m: 'Oct', c: 11 }, { m: 'Nov', c: 10 }, { m: 'Dec', c: 11 },
    ],
    mix: [
      { name: 'Videos', value: 14, fill: 'var(--foreground)' },
      { name: 'Shorts', value: 35, fill: 'var(--muted-foreground)' },
    ],
    dated: '49 dated',
  },
  watchlist: {
    kpis: [
      { label: 'Channels', value: '2' },
      { label: 'Items', value: '62' },
      { label: 'Views', value: '8.20M' },
      { label: 'Like Rate', value: '5.2%' },
      { label: 'Avg Length', value: '58s' },
      { label: 'Purity', value: '86/100', sub: 'Clean' },
    ],
    timeline: [
      { m: 'Jul', c: 8 }, { m: 'Aug', c: 10 }, { m: 'Sep', c: 9 },
      { m: 'Oct', c: 12 }, { m: 'Nov', c: 11 }, { m: 'Dec', c: 12 },
    ],
    mix: [
      { name: 'Videos', value: 24, fill: 'var(--foreground)' },
      { name: 'Shorts', value: 38, fill: 'var(--muted-foreground)' },
    ],
    dated: '62 dated',
  },
  all: {
    kpis: [
      { label: 'Channels', value: '4' },
      { label: 'Items', value: '111' },
      { label: 'Views', value: '10.0M' },
      { label: 'Like Rate', value: '4.9%' },
      { label: 'Avg Length', value: '51s' },
      { label: 'Purity', value: '90/100', sub: 'Clean' },
    ],
    timeline: [
      { m: 'Jul', c: 12 }, { m: 'Aug', c: 17 }, { m: 'Sep', c: 15 },
      { m: 'Oct', c: 23 }, { m: 'Nov', c: 21 }, { m: 'Dec', c: 23 },
    ],
    mix: [
      { name: 'Videos', value: 38, fill: 'var(--foreground)' },
      { name: 'Shorts', value: 73, fill: 'var(--muted-foreground)' },
    ],
    dated: '111 dated',
  },
};

const OUTLIERS = [
  { title: 'I Tested 5 Thumbnail Styles for 30 Days', views: '148K', mult: '4.6x', min: 3 },
  { title: 'Zero-Budget Lighting Setup That Works', views: '94K', mult: '3.1x', min: 3 },
  { title: 'Why 80% of Shorts Drop at 2 Seconds', views: '62K', mult: '2.1x', min: 2 },
];

export function PreviewDashboardView({
  onOpenBoard,
  onOpenFolders,
}: {
  onOpenBoard: () => void;
  onOpenFolders: () => void;
}) {
  const [scope, setScope] = useState<Scope>('owned');
  const [multFilter, setMultFilter] = useState<2 | 3>(2);
  const [pickedMonth, setPickedMonth] = useState<string | null>(null);
  const [pickedFormat, setPickedFormat] = useState<string | null>(null);
  const [pickedOutlier, setPickedOutlier] = useState<string | null>(null);
  const data = SCOPE_DATA[scope];
  const visibleOutliers = OUTLIERS.filter((o) => o.min >= multFilter);

  return (
    <div className="space-y-3.5 text-xs min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold tracking-tight text-foreground">Dashboard</h3>
          <p className="text-[0.6875rem] text-muted-foreground">
            Click scope tabs, chart bars, pie slices, or outliers below.
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBoard}
            className="h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] font-medium text-foreground inline-flex items-center gap-1 cursor-pointer"
          >
            Content Board <ArrowRight className="w-3 h-3 shrink-0" />
          </button>
          <button
            type="button"
            onClick={onOpenFolders}
            className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 text-[0.6875rem] font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <FolderOpen className="w-3 h-3 shrink-0" /> Switch
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-border bg-card p-0.5 gap-0.5">
          {([
            ['owned', 'My Channels', Tv],
            ['watchlist', 'Watchlist', Eye],
            ['all', 'Compare All', null],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setScope(id);
                setPickedMonth(null);
              }}
              className={`h-6 px-2.5 rounded-sm text-[0.6875rem] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                scope === id ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {Icon && <Icon className="w-3 h-3 shrink-0" />}
              {label}
            </button>
          ))}
        </div>
        <span className="text-[0.65625rem] text-muted-foreground font-mono">
          {pickedMonth ? `${pickedMonth} selected` : data.dated}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
        {data.kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-lg border border-border bg-card px-2.5 py-2">
            <div className="text-[0.5625rem] uppercase tracking-wider text-muted-foreground truncate">{kpi.label}</div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-base font-semibold tabular-nums text-foreground">{kpi.value}</span>
              {kpi.sub && <span className="text-[0.59375rem] text-muted-foreground">{kpi.sub}</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-secondary/50 px-3 py-2 text-[0.65625rem] text-foreground flex items-center gap-2">
        <AlertCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="truncate">
          <strong>Topic Focus:</strong>{' '}
          {scope === 'watchlist'
            ? 'Competitor posts 2.5x more consistently inside one narrow niche.'
            : '94% of your hashtags stay locked to one topic cluster.'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-2.5 min-w-0">
        <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold text-foreground">Publishing Timeline</div>
              <div className="text-[0.625rem] text-muted-foreground">Click any bar to inspect month</div>
            </div>
            <span className="text-[0.625rem] font-mono text-muted-foreground">{data.dated}</span>
          </div>
          <div className="h-[130px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.timeline}
                margin={{ top: 6, right: 4, left: -24, bottom: 0 }}
                onClick={(state) => {
                  if (state?.activeLabel) {
                    const m = String(state.activeLabel);
                    const row = data.timeline.find((x) => x.m === m);
                    setPickedMonth(row ? `${row.m}: ${row.c} uploads` : m);
                  }
                }}
              >
                <XAxis dataKey="m" tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <RTooltip
                  cursor={{ fill: 'var(--secondary)' }}
                  contentStyle={{
                    backgroundColor: 'var(--popover)',
                    borderColor: 'var(--border)',
                    color: 'var(--popover-foreground)',
                    borderRadius: 'var(--radius)',
                    fontSize: '0.6875rem',
                  }}
                />
                <Bar dataKey="c" name="Uploads" fill="var(--foreground)" radius={[3, 3, 0, 0]} isAnimationActive={false} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-3 flex flex-col justify-between gap-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-foreground">Content Mix</div>
              <div className="text-[0.625rem] text-muted-foreground">{pickedFormat ? `${pickedFormat} highlighted` : 'Click a format'}</div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 py-1">
            <div className="w-[100px] h-[100px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.mix}
                    dataKey="value"
                    innerRadius={30}
                    outerRadius={44}
                    strokeWidth={0}
                    isAnimationActive={false}
                    onClick={(_, idx) => setPickedFormat(data.mix[idx]?.name ?? null)}
                    className="cursor-pointer"
                  >
                    {data.mix.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} opacity={!pickedFormat || pickedFormat === entry.name ? 1 : 0.35} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 text-[0.6875rem]">
              {data.mix.map((m) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setPickedFormat((prev) => (prev === m.name ? null : m.name))}
                  className={`flex items-center gap-2 cursor-pointer transition-opacity ${
                    !pickedFormat || pickedFormat === m.name ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: m.fill }} />
                  <span className="text-muted-foreground w-11 text-left">{m.name}</span>
                  <strong className="font-mono text-foreground">{m.value}</strong>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="px-3 py-2 border-b border-border flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Flame className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> Outlier Videos
          </span>
          <div className="inline-flex rounded-sm border border-border bg-background p-0.5 gap-0.5">
            {([2, 3] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMultFilter(m)}
                className={`px-2 py-0.5 rounded-sm font-mono text-[0.625rem] cursor-pointer ${
                  multFilter === m ? 'bg-primary text-primary-foreground font-semibold' : 'text-muted-foreground'
                }`}
              >
                {m}x+
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-border">
          {visibleOutliers.map((o) => (
            <button
              key={o.title}
              type="button"
              onClick={() => setPickedOutlier((prev) => (prev === o.title ? null : o.title))}
              className="w-full px-3 py-1.5 text-left hover:bg-accent/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-foreground truncate">{o.title}</span>
                <span className="flex items-center gap-2 shrink-0 font-mono text-[0.625rem]">
                  <span className="text-muted-foreground">{o.views}</span>
                  <span className="px-1.5 py-px rounded-sm border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {o.mult}
                  </span>
                </span>
              </div>
              {pickedOutlier === o.title && (
                <div className="text-[0.625rem] text-muted-foreground mt-1">
                  Outperforming channel median by {o.mult}. Open in Content Board or study hook pacing.
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

type StageKey = 'idea' | 'edit' | 'ready' | 'published';
const STAGES: Array<{ id: StageKey; label: string }> = [
  { id: 'idea', label: 'Idea' },
  { id: 'edit', label: 'Edit' },
  { id: 'ready', label: 'Ready' },
  { id: 'published', label: 'Published' },
];

export function PreviewBoardView() {
  const [cards, setCards] = useState<Array<{ id: string; title: string; kind: 'Video' | 'Short'; stage: StageKey }>>([
    { id: '1', title: 'How I Edit 3x Faster With Hotkeys', kind: 'Video', stage: 'idea' },
    { id: '2', title: '1-Second Hook Fix #shorts', kind: 'Short', stage: 'edit' },
    { id: '3', title: 'Studio Gear Tour', kind: 'Video', stage: 'ready' },
    { id: '4', title: 'Thumbnail Mistakes Breakdown', kind: 'Video', stage: 'published' },
  ]);

  const advance = (id: string) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const idx = STAGES.findIndex((s) => s.id === c.stage);
        return { ...c, stage: STAGES[(idx + 1) % STAGES.length].id };
      }),
    );
  };

  const addSample = () => {
    const n = cards.length + 1;
    setCards((prev) => [{ id: String(Date.now()), title: `New Draft Idea #${n}`, kind: n % 2 === 0 ? 'Short' : 'Video', stage: 'idea' }, ...prev]);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">Content Board</h3>
          <p className="text-[0.6875rem] text-muted-foreground">Add drafts or move cards between columns</p>
        </div>
        <button
          type="button"
          onClick={addSample}
          className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
        >
          <Plus className="w-3 h-3 shrink-0" /> Add Idea
        </button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STAGES.map((st) => {
          const list = cards.filter((c) => c.stage === st.id);
          return (
            <div key={st.id} className="rounded-lg border border-border bg-card p-2.5 space-y-2 min-h-[240px]">
              <div className="flex items-center justify-between text-[0.65625rem] uppercase tracking-wider text-muted-foreground font-medium px-1">
                <span>{st.label}</span>
                <span className="font-mono">{list.length}</span>
              </div>
              {list.map((card) => (
                <div key={card.id} className="rounded-md border border-border bg-background p-2.5 space-y-2">
                  <span className="inline-block px-1.5 py-px rounded-sm bg-secondary border border-border text-[0.59375rem] text-muted-foreground">
                    {card.kind}
                  </span>
                  <div className="font-medium text-foreground leading-snug">{card.title}</div>
                  <button
                    type="button"
                    onClick={() => advance(card.id)}
                    className="h-6 px-2 rounded-sm border border-border bg-card hover:bg-accent text-[0.625rem] text-foreground inline-flex items-center gap-1 cursor-pointer"
                  >
                    Move <ArrowRight className="w-2.5 h-2.5 shrink-0" />
                  </button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const CHANNEL_BENCH: Record<'ishowspeed' | 'pewdiepie', { label: string; rows: Array<{ metric: string; mine: string; watch: string }> }> = {
  ishowspeed: {
    label: 'IShowSpeed',
    rows: [
      { metric: 'Avg Views / Video', mine: '18.4K', watch: '4.1M' },
      { metric: 'Avg Like Rate', mine: '3.9%', watch: '5.6%' },
      { metric: 'Upload Pace', mine: '1.2 / wk', watch: '3.0 / wk' },
      { metric: 'Hashtag Purity', mine: '96 / 100', watch: '89 / 100' },
    ],
  },
  pewdiepie: {
    label: 'PewDiePie',
    rows: [
      { metric: 'Avg Views / Video', mine: '32.1K', watch: '2.8M' },
      { metric: 'Avg Like Rate', mine: '5.4%', watch: '6.2%' },
      { metric: 'Upload Pace', mine: '2.0 / wk', watch: '1.5 / wk' },
      { metric: 'Hashtag Purity', mine: '92 / 100', watch: '94 / 100' },
    ],
  },
};

export function PreviewWatchlistView({
  selectedId,
  onSelectId,
}: {
  selectedId: 'ishowspeed' | 'pewdiepie';
  onSelectId: (id: 'ishowspeed' | 'pewdiepie') => void;
}) {
  const [refreshed, setRefreshed] = useState(false);
  const bench = CHANNEL_BENCH[selectedId];

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">Channels &amp; Watchlist</h3>
          <p className="text-[0.6875rem] text-muted-foreground">Competitors stay separated from your own KPIs</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshed((v) => !v)}
          className="h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] text-foreground inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3 text-muted-foreground shrink-0" />
          {refreshed ? 'Snapshot Updated' : 'Refresh Sample'}
        </button>
      </div>

      <div className="inline-flex rounded-md border border-border bg-card p-0.5 gap-0.5">
        {(['ishowspeed', 'pewdiepie'] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectId(id)}
            className={`h-6 px-2.5 rounded-sm text-[0.6875rem] cursor-pointer ${
              selectedId === id ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {CHANNEL_BENCH[id].label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card overflow-x-auto">
        <table className="w-full text-left">
          <thead className="border-b border-border bg-secondary/40 text-[0.625rem] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="py-2.5 px-3.5">Metric</th>
              <th className="py-2.5 px-3"><span className="inline-flex items-center gap-1.5 text-foreground"><Tv className="w-3 h-3 shrink-0" /> {bench.label}</span></th>
              <th className="py-2.5 px-3"><span className="inline-flex items-center gap-1.5 text-foreground"><Eye className="w-3 h-3 shrink-0" /> Watchlist</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {bench.rows.map((r) => (
              <tr key={r.metric}>
                <td className="py-2.5 px-3.5 text-foreground font-medium">{r.metric}</td>
                <td className="py-2.5 px-3 font-mono text-foreground">{r.mine}</td>
                <td className="py-2.5 px-3 font-mono text-muted-foreground">
                  {r.metric === 'Avg Views / Video' && refreshed ? '44.2K' : r.watch}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PreviewToolsView() {
  const [tool, setTool] = useState<'rpm' | 'watch'>('rpm');
  const [views, setViews] = useState(120_000);
  const [rpm, setRpm] = useState(4.5);
  const [avgSec, setAvgSec] = useState(210);
  const est = (views / 1000) * rpm;
  const watchHours = Math.round((views * avgSec) / 3600);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">Creator Tools</h3>
          <p className="text-[0.6875rem] text-muted-foreground">Interactive sample from {TOOL_CATALOG.length} tools</p>
        </div>
        <div className="inline-flex rounded-md border border-border bg-card p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => setTool('rpm')}
            className={`h-6 px-2.5 rounded-sm text-[0.6875rem] cursor-pointer ${tool === 'rpm' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground'}`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setTool('watch')}
            className={`h-6 px-2.5 rounded-sm text-[0.6875rem] cursor-pointer ${tool === 'watch' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground'}`}
          >
            Watch Hours
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            {tool === 'rpm' ? <DollarSign className="w-4 h-4 text-muted-foreground shrink-0" /> : <Clock className="w-4 h-4 text-muted-foreground shrink-0" />}
            {tool === 'rpm' ? 'Revenue & RPM Calculator' : 'Watch Time Calculator'}
          </span>
          <span className="px-2 py-0.5 rounded-md border border-border bg-secondary text-[0.625rem] text-muted-foreground">
            Exact Formula
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-[0.6875rem]">
              <span className="text-muted-foreground">Monthly Views</span>
              <span className="font-mono text-foreground">{views.toLocaleString()}</span>
            </div>
            <Slider ariaLabel="Preview monthly views" min={10_000} max={1_000_000} step={10_000} value={views} onChange={setViews} />
          </div>
          {tool === 'rpm' ? (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[0.6875rem]">
                <span className="text-muted-foreground">Custom RPM</span>
                <span className="font-mono text-foreground">${rpm.toFixed(2)}</span>
              </div>
              <Slider ariaLabel="Preview custom RPM" min={0.5} max={20} step={0.5} value={rpm} onChange={setRpm} />
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[0.6875rem]">
                <span className="text-muted-foreground">Avg View Duration</span>
                <span className="font-mono text-foreground">{avgSec}s</span>
              </div>
              <Slider ariaLabel="Preview avg duration" min={30} max={600} step={15} value={avgSec} onChange={setAvgSec} />
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-background p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              {tool === 'rpm' ? 'Estimated Monthly Revenue' : 'Total Watch Hours'}
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tabular-nums mt-0.5">
              {tool === 'rpm' ? `$${Math.round(est).toLocaleString()}` : `${watchHours.toLocaleString()} hrs`}
            </div>
          </div>
          <div className="font-mono text-[0.6875rem] text-muted-foreground">
            {tool === 'rpm'
              ? `(${views.toLocaleString()} / 1,000) x $${rpm.toFixed(2)}`
              : `(${views.toLocaleString()} x ${avgSec}s) / 3,600`}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PreviewFoldersView() {
  const [checked, setChecked] = useState(false);
  const [drive, setDrive] = useState<'gdrive' | 'local'>('gdrive');
  const version = getAppVersion();

  return (
    <div className="space-y-3 text-xs">
      <div>
        <h3 className="text-base font-semibold text-foreground">Folders &amp; Updates</h3>
        <p className="text-[0.6875rem] text-muted-foreground">Switch storage folder or check GitHub Releases manually</p>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 space-y-2.5">
        <div className="font-medium text-foreground">Active Storage Location (Sample)</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDrive('gdrive')}
            className={`h-7 px-3 rounded-md border text-[0.6875rem] cursor-pointer ${drive === 'gdrive' ? 'border-foreground bg-accent text-foreground font-medium' : 'border-border bg-background text-muted-foreground'}`}
          >
            Google Drive
          </button>
          <button
            type="button"
            onClick={() => setDrive('local')}
            className={`h-7 px-3 rounded-md border text-[0.6875rem] cursor-pointer ${drive === 'local' ? 'border-foreground bg-accent text-foreground font-medium' : 'border-border bg-background text-muted-foreground'}`}
          >
            Local SSD
          </button>
        </div>
        <div className="font-mono text-[0.6875rem] px-2.5 py-2 rounded-md border border-border bg-background text-foreground">
          {drive === 'gdrive' ? 'G:\\My Drive\\ChannelDesk-Data\\' : 'D:\\YouTube\\ChannelDesk-Data\\'}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <ArrowUpCircle className="w-4 h-4 text-muted-foreground shrink-0" />
            <span>App Version &amp; Updates</span>
            <span className="px-1.5 py-px rounded-sm border border-border bg-background font-mono text-[0.625rem] text-muted-foreground">
              v{version}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setChecked(true)}
            className="h-7 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-[0.6875rem] font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 text-muted-foreground shrink-0" /> Check for Updates
          </button>
        </div>
        {checked && (
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Running latest build (<strong>v{version}</strong>).</span>
          </div>
        )}
      </div>
    </div>
  );
}
