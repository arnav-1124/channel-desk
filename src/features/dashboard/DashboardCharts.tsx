import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATUS_LABELS, STATUS_ORDER, type DiscoveredItem } from '@/lib/schemas';

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

const TOOLTIP_STYLE = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  color: 'var(--foreground)',
  fontSize: '11.5px',
  boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
};

export interface DrillSelection {
  title: string;
  subtitle: string;
  items: DiscoveredItem[];
}

export function TimelineBarChart({
  items,
  rangeDays,
  onDrill,
}: {
  items: DiscoveredItem[];
  rangeDays: number | null;
  onDrill: (sel: DrillSelection) => void;
}) {
  const buckets = new Map<string, DiscoveredItem[]>();
  const dated = items.filter((i) => i.meta.scheduledFor && /^\d{4}-\d{2}-\d{2}/.test(i.meta.scheduledFor));
  const byDay = rangeDays !== null && rangeDays <= 30;

  for (const it of dated) {
    const d = it.meta.scheduledFor!;
    const key = byDay ? d.slice(5) : d.slice(0, 7);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(it);
  }

  const data = [...buckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([label, list]) => ({
      label: byDay ? label : label.slice(2),
      fullKey: label,
      count: list.length,
      items: list,
    }));

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Publishing Timeline</h2>
          <p className="text-[0.6875rem] text-muted-foreground">Click any bar to inspect the matching videos &amp; Shorts</p>
        </div>
        <span className="text-[0.65625rem] font-mono text-muted-foreground">{dated.length} dated</span>
      </div>

      {data.length === 0 ? (
        <div className="h-52 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground">
          No dated items in this filter range yet.
        </div>
      ) : (
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={10.5} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={10.5} tickLine={false} axisLine={false} width={28} />
              <RTooltip cursor={{ fill: 'var(--accent)', opacity: 0.45 }} contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="count"
                name="Uploads"
                fill="var(--chart-1)"
                maxBarSize={48}
                radius={[4, 4, 0, 0]}
                className="cursor-pointer"
                onClick={(entry) => {
                  const p = entry?.payload as (typeof data)[number] | undefined;
                  if (p) onDrill({ title: `Uploads in ${p.fullKey}`, subtitle: `${p.count} item(s)`, items: p.items });
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function FormatDonutChart({
  items,
  onDrill,
}: {
  items: DiscoveredItem[];
  onDrill: (sel: DrillSelection) => void;
}) {
  const videos = items.filter((i) => i.kind === 'video');
  const shorts = items.filter((i) => i.kind === 'short');
  const posts = items.filter((i) => i.kind === 'post');
  const data = [
    { name: 'Videos', value: videos.length, items: videos, color: CHART_COLORS[0] },
    { name: 'Shorts', value: shorts.length, items: shorts, color: CHART_COLORS[1] },
    { name: 'Posts', value: posts.length, items: posts, color: CHART_COLORS[2] },
  ].filter((d) => d.value > 0);

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Content Mix</h2>
        <p className="text-[0.6875rem] text-muted-foreground">Click a slice to list items by format</p>
      </div>

      {data.length === 0 ? (
        <div className="h-52 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground">
          No content yet.
        </div>
      ) : (
        <div className="h-52 flex items-center gap-4">
          <div className="flex-1 h-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <RTooltip contentStyle={TOOLTIP_STYLE} />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={2}
                  stroke="var(--card)"
                  strokeWidth={2}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    const p = entry?.payload as (typeof data)[number] | undefined;
                    if (p) onDrill({ title: p.name, subtitle: `${p.value} item(s)`, items: p.items });
                  }}
                >
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2.5 text-xs pr-2 shrink-0 min-w-[110px]">
            {data.map((d) => (
              <button
                key={d.name}
                type="button"
                onClick={() => onDrill({ title: d.name, subtitle: `${d.value} item(s)`, items: d.items })}
                className="w-full flex items-center justify-between gap-3 text-left hover:text-foreground text-muted-foreground cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color }} />
                  <span>{d.name}</span>
                </span>
                <span className="font-mono text-foreground tabular-nums">{d.value}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StageBreakdownChart({
  items,
  onDrill,
}: {
  items: DiscoveredItem[];
  onDrill: (sel: DrillSelection) => void;
}) {
  const data = STATUS_ORDER.map((status) => {
    const list = items.filter((i) => i.meta.status === status);
    return { status, label: STATUS_LABELS[status], count: list.length, items: list };
  });

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Progress by Stage</h2>
        <p className="text-[0.6875rem] text-muted-foreground">Click any stage to open those items</p>
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} stroke="var(--muted-foreground)" fontSize={10.5} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="label" width={78} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
            <RTooltip cursor={{ fill: 'var(--accent)', opacity: 0.45 }} contentStyle={TOOLTIP_STYLE} />
            <Bar
              dataKey="count"
              name="Items"
              fill="var(--chart-2)"
              maxBarSize={24}
              radius={[0, 4, 4, 0]}
              className="cursor-pointer"
              onClick={(entry) => {
                const p = entry?.payload as (typeof data)[number] | undefined;
                if (p && p.count > 0) onDrill({ title: `Stage: ${p.label}`, subtitle: `${p.count} item(s)`, items: p.items });
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function TopViewsChart({
  items,
  onDrill,
}: {
  items: DiscoveredItem[];
  onDrill: (sel: DrillSelection) => void;
}) {
  const data = [...items]
    .filter((i) => (i.meta.viewCount ?? 0) > 0)
    .sort((a, b) => (b.meta.viewCount ?? 0) - (a.meta.viewCount ?? 0))
    .slice(0, 8)
    .map((it) => ({
      name: (it.meta.title || it.slug).slice(0, 22),
      views: it.meta.viewCount ?? 0,
      likes: it.meta.likeCount ?? 0,
      item: it,
    }));

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Top Performing Uploads (Views)</h2>
        <p className="text-[0.6875rem] text-muted-foreground">Click a bar to inspect that upload&apos;s full details</p>
      </div>

      {data.length === 0 ? (
        <div className="h-56 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground px-4 text-center">
          No public view counts imported yet. Use &ldquo;Import from YouTube&rdquo; or &ldquo;Refresh&rdquo; on the Channels page.
        </div>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ left: 8, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={9.5} tickLine={false} axisLine={false} interval={0} angle={-18} textAnchor="end" height={48} />
              <YAxis stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}K` : String(v))} />
              <RTooltip cursor={{ fill: 'var(--accent)', opacity: 0.45 }} contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="views"
                name="Views"
                fill="var(--chart-1)"
                maxBarSize={48}
                radius={[4, 4, 0, 0]}
                className="cursor-pointer"
                onClick={(entry) => {
                  const p = entry?.payload as (typeof data)[number] | undefined;
                  if (p) onDrill({ title: p.item.meta.title || p.item.slug, subtitle: `${p.views.toLocaleString()} views`, items: [p.item] });
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function ReadinessHealthChart({
  items,
  onDrill,
}: {
  items: DiscoveredItem[];
  onDrill: (sel: DrillSelection) => void;
}) {
  const nonPost = items.filter((i) => i.kind !== 'post');
  const denom = Math.max(1, nonPost.length);
  const rows = [
    { label: 'Cover Image Ready', missing: nonPost.filter((i) => !i.assets.some((a) => a.kind === 'thumbnail') && !i.meta.cloudLinks?.thumbUrl), total: nonPost.length },
    { label: 'Tags Added', missing: nonPost.filter((i) => i.meta.tags.length === 0), total: nonPost.length },
    { label: 'Description Written', missing: nonPost.filter((i) => i.meta.description.trim().length === 0), total: nonPost.length },
    { label: 'Video / Cloud Link', missing: nonPost.filter((i) => !i.assets.some((a) => a.kind === 'video') && !i.meta.cloudLinks?.videoUrl), total: nonPost.length },
    { label: 'Captions / Cloud Link', missing: nonPost.filter((i) => !i.assets.some((a) => a.kind === 'caption') && !i.meta.cloudLinks?.captionsUrl), total: nonPost.length },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3.5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Upload Readiness Health</h2>
        <p className="text-[0.6875rem] text-muted-foreground">Click any row to see which uploads are missing that item</p>
      </div>

      <div className="space-y-3 text-xs">
        {rows.map((r) => {
          const ok = r.total - r.missing.length;
          const pct = r.total > 0 ? Math.round((ok / denom) * 100) : 0;
          return (
            <button
              key={r.label}
              type="button"
              onClick={() => onDrill({ title: `Missing: ${r.label}`, subtitle: `${r.missing.length} item(s)`, items: r.missing })}
              className="w-full text-left space-y-1 cursor-pointer group"
            >
              <div className="flex items-center justify-between text-[0.6875rem]">
                <span className="text-muted-foreground group-hover:text-foreground transition-colors">{r.label}</span>
                <span className="font-mono text-foreground tabular-nums">
                  {ok}/{r.total} <span className="text-muted-foreground">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden border border-border">
                <div className="h-full rounded-full bg-chart-1 transition-all duration-300" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
