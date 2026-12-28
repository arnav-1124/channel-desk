import { Link } from '@tanstack/react-router';
import { ExternalLink } from 'lucide-react';
import { KindBadge } from '@/features/dashboard/ItemCard';
import type { DiscoveredItem } from '@/lib/schemas';

function formatDuration(sec?: number | null): string {
  if (!sec || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ChannelItemsPanel({
  channelSlug,
  role,
  items,
}: {
  channelSlug: string;
  role: 'owned' | 'watchlist';
  items: DiscoveredItem[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2">
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
        <span>Items in this channel ({items.length})</span>
        {role === 'owned' && (
          <Link
            to="/content"
            search={{ channel: channelSlug, kind: undefined }}
            className="text-[0.6875rem] text-sky-600 dark:text-sky-400 hover:underline"
          >
            Open on Content Board →
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">No items yet.</p>
      ) : role === 'watchlist' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-border text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 px-2">Type</th>
                <th className="py-2 px-2 text-right">Views</th>
                <th className="py-2 px-2 text-right">Likes</th>
                <th className="py-2 px-2 text-right">Length</th>
                <th className="py-2 px-2">Uploaded</th>
                <th className="py-2 pl-2">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((it) => (
                <tr key={`${it.kind}-${it.slug}`} className="hover:bg-accent/40">
                  <td className="py-2 pr-3 font-medium text-foreground max-w-[300px] truncate">{it.meta.title || it.slug}</td>
                  <td className="py-2 px-2"><KindBadge kind={it.kind} /></td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">{it.meta.viewCount?.toLocaleString() ?? '—'}</td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">{it.meta.likeCount?.toLocaleString() ?? '—'}</td>
                  <td className="py-2 px-2 text-right font-mono text-muted-foreground">{formatDuration(it.meta.durationSeconds)}</td>
                  <td className="py-2 px-2 font-mono text-[0.65625rem] text-muted-foreground">{it.meta.scheduledFor ?? '—'}</td>
                  <td className="py-2 pl-2">
                    {it.meta.publishedUrl ? (
                      <a href={it.meta.publishedUrl} target="_blank" rel="noreferrer" aria-label="Open on YouTube" className="text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((it) => (
            <Link
              key={`${it.kind}-${it.slug}`}
              to="/items/$channelSlug/$kind/$itemSlug"
              params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }}
              className="py-2.5 flex items-center justify-between gap-2 hover:text-foreground text-muted-foreground"
            >
              <span className="flex items-center gap-2 min-w-0">
                <KindBadge kind={it.kind} />
                <span className="font-medium text-foreground truncate">{it.meta.title || it.slug}</span>
              </span>
              <span className="uppercase text-[0.625rem] text-muted-foreground shrink-0">{it.meta.status}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
