import { useMemo, useState } from 'react';
import { ExternalLink, Flame } from 'lucide-react';
import { findOutlierVideos } from '@/lib/researchInsights';
import type { DiscoveredItem } from '@/lib/schemas';

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function OutliersCard({
  items,
  onSelectItem,
}: {
  items: DiscoveredItem[];
  onSelectItem?: (item: DiscoveredItem) => void;
}) {
  const [threshold, setThreshold] = useState<2 | 3 | 5>(2);
  const hasEnough = useMemo(
    () => items.filter((i) => typeof i.meta.viewCount === 'number' && i.meta.viewCount > 0).length >= 3,
    [items],
  );
  const outliers = useMemo(() => findOutlierVideos(items, threshold, 8), [items, threshold]);

  if (!hasEnough) return null;

  return (
    <section className="rounded-xl border border-border bg-card overflow-hidden text-xs">
      <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Flame className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-foreground">Outlier Video Finder</h2>
            <p className="text-[0.6875rem] text-muted-foreground">
              Videos outperforming their own channel&apos;s median views — spot winning topics fast
            </p>
          </div>
        </div>
        <div className="inline-flex rounded-md border border-border bg-background p-0.5 gap-0.5">
          {([2, 3, 5] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setThreshold(m)}
              className={`h-6 px-2 rounded-sm text-[0.6875rem] font-mono cursor-pointer transition-colors ${
                threshold === m ? 'bg-primary text-primary-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {m}×+
            </button>
          ))}
        </div>
      </div>

      {outliers.length === 0 ? (
        <div className="px-5 py-6 text-center text-muted-foreground">
          No videos hit {threshold}× their channel median yet. Lower the threshold or import more videos.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-border bg-muted/40 text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2 px-5">Video</th>
                <th className="py-2 px-3">Channel</th>
                <th className="py-2 px-3 text-right">Views</th>
                <th className="py-2 px-3 text-right">Median</th>
                <th className="py-2 px-3 text-right">Score</th>
                <th className="py-2 px-4 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {outliers.map((o) => {
                const badgeClass =
                  o.tier === 'Breakout'
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : o.tier === 'Strong'
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                      : 'bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-300';
                return (
                  <tr
                    key={`${o.item.channelSlug}-${o.item.kind}-${o.item.slug}`}
                    className="hover:bg-accent/40 cursor-pointer"
                    onClick={() => onSelectItem?.(o.item)}
                  >
                    <td className="py-2.5 px-5 font-medium text-foreground max-w-[340px] truncate">
                      {o.item.meta.title || o.item.slug}
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[140px]">
                      {o.item.channelSlug}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-foreground tabular-nums">
                      {fmtCompact(o.views)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-muted-foreground tabular-nums">
                      {fmtCompact(o.channelMedian)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-sm border font-mono text-[0.65625rem] font-semibold ${badgeClass}`}>
                        {o.multiplier.toFixed(1)}×
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      {o.item.meta.publishedUrl ? (
                        <a
                          href={o.item.meta.publishedUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Open video on YouTube"
                          className="text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
