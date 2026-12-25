import { STATUS_LABELS, STATUS_ORDER, type ContentStatus, type DiscoveredItem } from '@/lib/schemas';
import { Tooltip } from '@/components/ui/Tooltip';

const STAGE_HEX: Record<ContentStatus, string> = {
  idea: '#71717a',
  script: '#38bdf8',
  audio: '#22d3ee',
  production: '#818cf8',
  edit: '#a78bfa',
  review: '#fbbf24',
  ready: '#34d399',
  published: '#f4f4f5',
};

export function TimelineBarChart({
  items,
  rangeDays,
}: {
  items: DiscoveredItem[];
  rangeDays: number | null;
}) {
  // Group dated items by month (for 90d+/all) or week/day bucket
  const buckets = new Map<string, number>();
  const dated = items
    .map((i) => i.meta.scheduledFor)
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}/.test(d)))
    .sort();

  const byDay = rangeDays !== null && rangeDays <= 30;
  for (const d of dated) {
    const key = byDay ? d.slice(5) : d.slice(0, 7);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const entries = [...buckets.entries()].slice(-14);
  const maxVal = Math.max(1, ...entries.map(([, v]) => v));

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">Publishing Timeline</h2>
          <p className="text-[11px] text-ink-muted">
            {byDay ? 'Uploads & scheduled items per day' : 'Uploads & scheduled items per month'}
          </p>
        </div>
        <span className="text-[10.5px] font-mono text-ink-muted">{dated.length} dated</span>
      </div>

      {entries.length === 0 ? (
        <div className="h-44 rounded-lg border border-dashed border-white/[0.08] flex items-center justify-center text-xs text-ink-muted">
          No dated videos or Shorts inside this filter period yet.
        </div>
      ) : (
        <div className="h-44 flex items-end gap-2 pt-4">
          {entries.map(([label, count]) => {
            const pct = Math.max(8, Math.round((count / maxVal) * 100));
            return (
              <Tooltip key={label} content={`${label}: ${count} item${count === 1 ? '' : 's'}`} side="top">
                <div className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group min-w-0">
                  <span className="text-[10px] font-mono text-ink-muted group-hover:text-white transition-colors tabular-nums">
                    {count}
                  </span>
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full max-w-[38px] rounded-t-md bg-gradient-to-t from-sky-500/55 to-emerald-400/90 group-hover:brightness-125 transition-all"
                  />
                  <span className="text-[9.5px] font-mono text-ink-muted truncate max-w-full">
                    {byDay ? label : label.slice(2)}
                  </span>
                </div>
              </Tooltip>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FormatDonutChart({ items }: { items: DiscoveredItem[] }) {
  const videos = items.filter((i) => i.kind === 'video').length;
  const shorts = items.filter((i) => i.kind === 'short').length;
  const posts = items.filter((i) => i.kind === 'post').length;
  const total = Math.max(1, videos + shorts + posts);

  const slices = [
    { label: 'Videos', count: videos, color: '#38bdf8' },
    { label: 'Shorts', count: shorts, color: '#e879f9' },
    { label: 'Posts', count: posts, color: '#fbbf24' },
  ];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-white">Content Mix</h2>
        <p className="text-[11px] text-ink-muted">Share of videos, Shorts, and community posts</p>
      </div>

      <div className="flex items-center justify-center gap-6 py-2">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
            <circle cx="66" cy="66" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
            {videos + shorts + posts > 0 &&
              slices.map((s) => {
                if (s.count === 0) return null;
                const dash = (s.count / total) * circumference;
                const el = (
                  <circle
                    key={s.label}
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="14"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += dash;
                return el;
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-white tabular-nums">{items.length}</span>
            <span className="text-[10px] text-ink-muted">total</span>
          </div>
        </div>

        <div className="space-y-2.5 text-xs min-w-[120px]">
          {slices.map((s) => (
            <div key={s.label} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-ink-secondary">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                {s.label}
              </span>
              <span className="font-mono text-white tabular-nums">
                {s.count}{' '}
                <span className="text-ink-muted text-[10px]">
                  ({items.length > 0 ? Math.round((s.count / total) * 100) : 0}%)
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StageBreakdownChart({ items }: { items: DiscoveredItem[] }) {
  const maxVal = Math.max(1, ...STATUS_ORDER.map((s) => items.filter((i) => i.meta.status === s).length));

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-3.5">
      <div>
        <h2 className="text-sm font-semibold text-white">Progress by Stage</h2>
        <p className="text-[11px] text-ink-muted">How many items sit in each step from Idea to Published</p>
      </div>

      <div className="space-y-2 text-xs">
        {STATUS_ORDER.map((status) => {
          const n = items.filter((i) => i.meta.status === status).length;
          const pct = n === 0 ? 0 : Math.max(4, Math.round((n / maxVal) * 100));
          return (
            <div key={status} className="grid grid-cols-[84px_1fr_32px] items-center gap-3">
              <span className="text-[11px] text-ink-secondary truncate">{STATUS_LABELS[status]}</span>
              <div className="h-2.5 rounded-full bg-canvas overflow-hidden border border-white/[0.04]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, background: STAGE_HEX[status] }}
                />
              </div>
              <span className="font-mono text-[11px] text-right text-white tabular-nums">{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ReadinessHealthChart({ items }: { items: DiscoveredItem[] }) {
  const nonPost = items.filter((i) => i.kind !== 'post');
  const denom = Math.max(1, nonPost.length);
  const rows = [
    { label: 'Cover Image Ready', ok: nonPost.filter((i) => i.assets.some((a) => a.kind === 'thumbnail')).length, total: nonPost.length, color: 'bg-sky-400' },
    { label: 'Tags Added', ok: nonPost.filter((i) => i.meta.tags.length > 0).length, total: nonPost.length, color: 'bg-emerald-400' },
    { label: 'Description Written', ok: nonPost.filter((i) => i.meta.description.trim().length > 0).length, total: nonPost.length, color: 'bg-violet-400' },
    { label: 'Video File Attached', ok: nonPost.filter((i) => i.assets.some((a) => a.kind === 'video')).length, total: nonPost.length, color: 'bg-amber-400' },
    { label: 'Captions Attached', ok: nonPost.filter((i) => i.assets.some((a) => a.kind === 'caption')).length, total: nonPost.length, color: 'bg-fuchsia-400' },
  ];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-3.5">
      <div>
        <h2 className="text-sm font-semibold text-white">Upload Readiness Health</h2>
        <p className="text-[11px] text-ink-muted">Share of your videos &amp; Shorts with key upload items complete</p>
      </div>

      <div className="space-y-3 text-xs">
        {rows.map((r) => {
          const pct = nonPost.length > 0 ? Math.round((r.ok / denom) * 100) : 0;
          return (
            <div key={r.label} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-ink-secondary">{r.label}</span>
                <span className="font-mono text-white tabular-nums">
                  {r.ok}/{r.total} <span className="text-ink-muted">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-canvas overflow-hidden border border-white/[0.04]">
                <div className={`h-full rounded-full ${r.color} transition-all`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
