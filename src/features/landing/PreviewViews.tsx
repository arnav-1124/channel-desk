import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  ChevronDown,
  DollarSign,
  Eye,
  Flame,
  FolderOpen,
  RefreshCw,
  Sparkles,
  Tv,
} from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Slider } from '@/components/ui/Slider';
import { getAppVersion } from '@/lib/appUpdater';

type Scope = 'owned' | 'watchlist' | 'all';

const SCOPE_DATA: Record<
  Scope,
  {
    kpis: Array<{ label: string; value: string; sub?: string }>;
    timeline: Array<{ m: string; c: number }>;
    mix: Array<{ name: string; value: number; color: string }>;
    dated: string;
  }
> = {
  owned: {
    kpis: [
      { label: 'Channels', value: '2' },
      { label: 'Items Analyzed', value: '49' },
      { label: 'Imported Views', value: '1.84M' },
      { label: 'Avg Like Rate', value: '4.6%' },
      { label: 'Avg Length', value: '42s' },
      { label: 'Hashtag Purity', value: '94/100', sub: 'Clean' },
    ],
    timeline: [
      { m: '26-07', c: 4 },
      { m: '26-08', c: 7 },
      { m: '26-09', c: 6 },
      { m: '26-10', c: 11 },
      { m: '26-11', c: 10 },
      { m: '26-12', c: 11 },
    ],
    mix: [
      { name: 'Videos', value: 14, color: 'var(--foreground)' },
      { name: 'Shorts', value: 35, color: 'var(--muted-foreground)' },
    ],
    dated: '49 dated',
  },
  watchlist: {
    kpis: [
      { label: 'Channels', value: '2' },
      { label: 'Items Analyzed', value: '62' },
      { label: 'Imported Views', value: '8.20M' },
      { label: 'Avg Like Rate', value: '5.2%' },
      { label: 'Avg Length', value: '58s' },
      { label: 'Hashtag Purity', value: '86/100', sub: 'Clean' },
    ],
    timeline: [
      { m: '26-07', c: 8 },
      { m: '26-08', c: 10 },
      { m: '26-09', c: 9 },
      { m: '26-10', c: 12 },
      { m: '26-11', c: 11 },
      { m: '26-12', c: 12 },
    ],
    mix: [
      { name: 'Videos', value: 24, color: 'var(--foreground)' },
      { name: 'Shorts', value: 38, color: 'var(--muted-foreground)' },
    ],
    dated: '62 dated',
  },
  all: {
    kpis: [
      { label: 'Channels', value: '4' },
      { label: 'Items Analyzed', value: '111' },
      { label: 'Imported Views', value: '10.0M' },
      { label: 'Avg Like Rate', value: '4.9%' },
      { label: 'Avg Length', value: '51s' },
      { label: 'Hashtag Purity', value: '90/100', sub: 'Clean' },
    ],
    timeline: [
      { m: '26-07', c: 12 },
      { m: '26-08', c: 17 },
      { m: '26-09', c: 15 },
      { m: '26-10', c: 23 },
      { m: '26-11', c: 21 },
      { m: '26-12', c: 23 },
    ],
    mix: [
      { name: 'Videos', value: 38, color: 'var(--foreground)' },
      { name: 'Shorts', value: 73, color: 'var(--muted-foreground)' },
    ],
    dated: '111 dated',
  },
};

const OUTLIERS = [
  { title: 'I Tested 5 Thumbnail Styles for 30 Days', views: '148K', mult: '4.6×', min: 3 },
  { title: 'Zero-Budget Lighting Setup That Works', views: '94K', mult: '3.1×', min: 3 },
  { title: 'Why 80% of Shorts Die at 2 Seconds', views: '62K', mult: '2.1×', min: 2 },
];

export function PreviewDashboardView({ onOpenBoard }: { onOpenBoard: () => void }) {
  const [scope, setScope] = useState<Scope>('owned');
  const [multFilter, setMultFilter] = useState<2 | 3>(2);
  const data = SCOPE_DATA[scope];
  const visibleOutliers = OUTLIERS.filter((o) => o.min >= multFilter);

  return (
    <div className="space-y-3.5 text-xs">
      {/* Real Dashboard Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-foreground">Dashboard</h3>
          <p className="text-[0.6875rem] text-muted-foreground">
            Deep insights for your own channels and competitors — click any chart bar or toggle scope.
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBoard}
            className="h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] font-medium text-foreground inline-flex items-center gap-1 cursor-pointer"
          >
            Content Board <ArrowRight className="w-3 h-3" />
          </button>
          <span className="h-7 px-2.5 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-medium inline-flex items-center gap-1">
            <FolderOpen className="w-3 h-3" /> Switch Folder
          </span>
        </div>
      </div>

      {/* Real Scope Switcher + Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex rounded-md border border-border bg-card p-0.5 gap-0.5">
          {([
            ['owned', 'My Channels', Tv],
            ['watchlist', 'Watchlist', Eye],
            ['all', 'Compare All', Sparkles],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className={`h-6 px-2 rounded-sm text-[0.6875rem] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                scope === id ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" /> {label}
            </button>
          ))}
        </div>
        {['All time', 'All Selected Channels', 'All Formats'].map((f) => (
          <span
            key={f}
            className="hidden sm:inline-flex h-7 px-2 rounded-md border border-border bg-card text-[0.65625rem] text-foreground items-center gap-1"
          >
            {f} <ChevronDown className="w-3 h-3 text-muted-foreground" />
          </span>
        ))}
        <span className="ml-auto text-[0.65625rem] text-muted-foreground">
          <strong className="text-foreground">{data.kpis[1].value}</strong> items
        </span>
      </div>

      {/* Real 6-Column KPI Strip */}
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

      {/* Real Alert Strip */}
      <div className="rounded-lg border border-border bg-secondary/50 px-3 py-2 text-[0.65625rem] text-foreground flex items-center gap-2">
        <AlertCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="truncate">
          <strong>Topic Focus:</strong> {scope === 'watchlist' ? 'Competitor posts 2.5× more consistently with focused gaming tags.' : '94% of your hashtags stay locked to one niche cluster.'}
        </span>
      </div>

      {/* Exact Real Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-2.5">
        <div className="rounded-lg border border-border bg-card p-3 space-y-1.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold text-foreground">Publishing Timeline</div>
              <div className="text-[0.625rem] text-muted-foreground">Click any bar to inspect the matching videos &amp; Shorts</div>
            </div>
            <span className="text-[0.625rem] font-mono text-muted-foreground">{data.dated}</span>
          </div>
          <div className="h-[130px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.timeline} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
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
                <Bar dataKey="c" name="Uploads" fill="var(--foreground)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-3 flex flex-col justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-foreground">Content Mix</div>
            <div className="text-[0.625rem] text-muted-foreground">Click a slice to list items by format</div>
          </div>
          <div className="flex items-center justify-center gap-4 py-1">
            <div className="w-[100px] h-[100px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.mix} dataKey="value" innerRadius={31} outerRadius={45} strokeWidth={0}>
                    {data.mix.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 text-[0.6875rem]">
              {data.mix.map((m) => (
                <div key={m.name} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: m.color }} />
                  <span className="text-muted-foreground w-11">{m.name}</span>
                  <strong className="font-mono text-foreground">{m.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Real Outlier Video Finder */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="px-3 py-2 border-b border-border flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" /> Outlier Video Finder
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
                {m}×+
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-border">
          {visibleOutliers.map((o) => (
            <div key={o.title} className="px-3 py-1.5 flex items-center justify-between gap-3">
              <span className="text-foreground truncate">{o.title}</span>
              <span className="flex items-center gap-2 shrink-0 font-mono text-[0.625rem]">
                <span className="text-muted-foreground">{o.views}</span>
                <span className="px-1.5 py-px rounded-sm border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                  {o.mult}
                </span>
              </span>
            </div>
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
    { id: '1', title: 'How I Edit 3× Faster With Hotkeys', kind: 'Video', stage: 'idea' },
    { id: '2', title: '1-Second Hook Fix #shorts', kind: 'Short', stage: 'edit' },
    { id: '3', title: '2026 Studio Gear Tour', kind: 'Video', stage: 'ready' },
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

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Content Board</h3>
          <p className="text-[0.6875rem] text-muted-foreground">Click <strong className="text-foreground">Move →</strong> on any card to test stages live</p>
        </div>
        <span className="font-mono text-[0.65625rem] text-muted-foreground">{cards.length} sample items</span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STAGES.map((st) => {
          const list = cards.filter((c) => c.stage === st.id);
          return (
            <div key={st.id} className="rounded-lg border border-border bg-card p-2.5 space-y-2 min-h-[250px]">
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
                    Move <ArrowRight className="w-2.5 h-2.5" />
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

export function PreviewWatchlistView() {
  const [refreshed, setRefreshed] = useState(false);
  const rows = [
    { metric: 'Avg Views / Video', mine: '18.4K', watch: refreshed ? '44.2K' : '41.8K' },
    { metric: 'Avg Like Rate', mine: '3.9%', watch: '5.1%' },
    { metric: 'Upload Pace', mine: '1.2 / wk', watch: '2.5 / wk' },
    { metric: 'Hashtag Purity', mine: '96 / 100', watch: '88 / 100' },
  ];

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Channels &amp; Watchlist</h3>
          <p className="text-[0.6875rem] text-muted-foreground">Competitors stay isolated from your own Dashboard KPIs</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshed((v) => !v)}
          className="h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] text-foreground inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3 text-cyan-500" />
          {refreshed ? 'Snapshot Saved!' : 'Refresh All (2)'}
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full text-left">
          <thead className="border-b border-border bg-secondary/40 text-[0.625rem] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="py-2.5 px-3.5">Metric</th>
              <th className="py-2.5 px-3"><span className="inline-flex items-center gap-1.5 text-foreground"><Tv className="w-3 h-3 text-rose-500" /> My Channel</span></th>
              <th className="py-2.5 px-3"><span className="inline-flex items-center gap-1.5 text-foreground"><Eye className="w-3 h-3 text-sky-500" /> Watchlist</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.metric}>
                <td className="py-2.5 px-3.5 text-foreground font-medium">{r.metric}</td>
                <td className="py-2.5 px-3 font-mono text-foreground">{r.mine}</td>
                <td className="py-2.5 px-3 font-mono text-muted-foreground">{r.watch}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {refreshed && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[0.6875rem] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Updated sample snapshot saved (+2.4K avg views delta tracked automatically).
        </div>
      )}
    </div>
  );
}

export function PreviewToolsView() {
  const [views, setViews] = useState(120_000);
  const [rpm, setRpm] = useState(4.5);
  const est = (views / 1000) * rpm;

  return (
    <div className="space-y-3 text-xs">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Free YouTube Creator Tools</h3>
        <p className="text-[0.6875rem] text-muted-foreground">Interactive preview of 1 of 32 zero-ad creator tools</p>
      </div>
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <DollarSign className="w-4 h-4 text-emerald-500" /> Revenue &amp; RPM Calculator
          </span>
          <span className="px-2 py-0.5 rounded-md border border-sky-500/25 bg-sky-500/10 text-[0.625rem] text-sky-700 dark:text-sky-300">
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
          <div className="space-y-1.5">
            <div className="flex justify-between text-[0.6875rem]">
              <span className="text-muted-foreground">Custom RPM</span>
              <span className="font-mono text-foreground">${rpm.toFixed(2)}</span>
            </div>
            <Slider ariaLabel="Preview custom RPM" min={0.5} max={20} step={0.5} value={rpm} onChange={setRpm} />
          </div>
        </div>
        <div className="rounded-lg border border-border bg-background p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Estimated Monthly Revenue</div>
            <div className="text-2xl font-bold font-mono text-foreground tabular-nums mt-0.5">${Math.round(est).toLocaleString()}</div>
          </div>
          <div className="font-mono text-[0.6875rem] text-muted-foreground">
            ({views.toLocaleString()} ÷ 1,000) × ${rpm.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PreviewFoldersView() {
  const [checked, setChecked] = useState(false);
  const version = getAppVersion();

  return (
    <div className="space-y-3 text-xs">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Folders &amp; Storage</h3>
        <p className="text-[0.6875rem] text-muted-foreground">This is where the real scan-first Check for Updates button lives</p>
      </div>
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <ArrowUpCircle className="w-4 h-4 text-emerald-500 shrink-0" />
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
            <RefreshCw className="w-3 h-3 text-cyan-500" /> Check for Updates
          </button>
        </div>
        {checked && (
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>You are on the latest version (<strong>v{version}</strong>).</span>
          </div>
        )}
      </div>
    </div>
  );
}
