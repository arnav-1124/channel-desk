import { Eye, Tv } from 'lucide-react';
import { computeBenchmarkMetrics } from '@/lib/insights';
import type { DiscoveredItem } from '@/lib/schemas';

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function ComparisonCard({
  ownedItems,
  watchlistItems,
}: {
  ownedItems: DiscoveredItem[];
  watchlistItems: DiscoveredItem[];
}) {
  if (ownedItems.length === 0 || watchlistItems.length === 0) return null;
  const mine = computeBenchmarkMetrics(ownedItems);
  const watch = computeBenchmarkMetrics(watchlistItems);

  const rows: Array<{ label: string; myVal: string; watchVal: string; hint: string }> = [
    { label: 'Videos Analyzed', myVal: String(mine.count), watchVal: String(watch.count), hint: 'Active items in each bucket' },
    { label: 'Avg Views / Video', myVal: mine.avgViews > 0 ? fmtNum(mine.avgViews) : '—', watchVal: watch.avgViews > 0 ? fmtNum(watch.avgViews) : '—', hint: 'Average across imported videos with views' },
    { label: 'Avg Like Rate', myVal: mine.likeRatePct !== null ? `${mine.likeRatePct.toFixed(2)}%` : '—', watchVal: watch.likeRatePct !== null ? `${watch.likeRatePct.toFixed(2)}%` : '—', hint: 'Higher likes per view signals stronger viewer hook' },
    { label: 'Avg Length', myVal: mine.avgDurationSec ? `${mine.avgDurationSec}s` : '—', watchVal: watch.avgDurationSec ? `${watch.avgDurationSec}s` : '—', hint: 'Keep Shorts pace tight to match niche winners' },
    { label: 'Avg Title Length', myVal: `${mine.avgTitleLen} chars`, watchVal: `${watch.avgTitleLen} chars`, hint: 'Short readable hooks work best on mobile' },
    { label: 'Hashtag Purity', myVal: `${mine.purityScore}/100`, watchVal: `${watch.purityScore}/100`, hint: 'Focused topic tags help YouTube pick the right audience' },
  ];

  return (
    <section className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">My Channels vs. Watchlist Benchmark</h2>
          <p className="text-[0.6875rem] text-muted-foreground">Quick side-by-side check to spot what winning channels do differently</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-border bg-muted/40 text-[0.65625rem] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="py-2.5 px-5">Metric</th>
              <th className="py-2.5 px-4">
                <span className="inline-flex items-center gap-1.5 text-foreground"><Tv className="w-3.5 h-3.5 text-rose-500" /> My Channels</span>
              </th>
              <th className="py-2.5 px-4">
                <span className="inline-flex items-center gap-1.5 text-foreground"><Eye className="w-3.5 h-3.5 text-sky-500" /> Watchlist</span>
              </th>
              <th className="py-2.5 px-4 hidden md:table-cell">Takeaway</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.label} className="hover:bg-accent/30">
                <td className="py-2.5 px-5 font-medium text-foreground">{r.label}</td>
                <td className="py-2.5 px-4 font-mono text-foreground tabular-nums">{r.myVal}</td>
                <td className="py-2.5 px-4 font-mono text-foreground tabular-nums">{r.watchVal}</td>
                <td className="py-2.5 px-4 text-muted-foreground hidden md:table-cell">{r.hint}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(mine.topKeywords.length > 0 || watch.topKeywords.length > 0) && (
        <div className="px-5 py-3 border-t border-border bg-muted/20 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[0.6875rem]">
          <div>
            <span className="text-muted-foreground">Your top title words: </span>
            <span className="font-medium text-foreground">{mine.topKeywords.join(', ') || '—'}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Watchlist top words: </span>
            <span className="font-medium text-foreground">{watch.topKeywords.join(', ') || '—'}</span>
          </div>
        </div>
      )}
    </section>
  );
}
