import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { KindBadge } from './ItemCard';
import type { DrillSelection } from './DashboardCharts';
import { STATUS_LABELS } from '@/lib/schemas';

/** Flat right-side detail panel revealed whenever a user clicks a chart bar, slice, or insight row. */
export function DrillDownDrawer({
  selection,
  onClose,
  onOpenItem,
}: {
  selection: DrillSelection | null;
  onClose: () => void;
  onOpenItem?: (item: DrillSelection['items'][number]) => void;
}) {
  useEffect(() => {
    if (!selection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection, onClose]);

  if (!selection) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-label={selection.title}
        className="relative h-full w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col"
      >
        <header className="px-5 py-4 border-b border-border flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground truncate">{selection.title}</h2>
            <p className="text-[0.6875rem] text-muted-foreground mt-0.5">{selection.subtitle}</p>
          </div>
          <IconButton tooltip="Close panel" shortcut="Esc" onClick={onClose} className="w-7 h-7 shrink-0">
            <X className="w-4 h-4" />
          </IconButton>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 text-xs">
          {selection.items.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No items match this slice.</div>
          ) : (
            selection.items.map((it) => (
              <div
                key={`${it.channelSlug}-${it.kind}-${it.slug}`}
                className="rounded-lg border border-border bg-background p-3 space-y-1.5 hover:border-foreground/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <KindBadge kind={it.kind} />
                    <span className="text-[0.625rem] text-muted-foreground truncate">{it.channelSlug}</span>
                  </div>
                  <span className="text-[0.625rem] font-medium text-muted-foreground uppercase">{STATUS_LABELS[it.meta.status]}</span>
                </div>
                <div className="font-medium text-foreground leading-snug">{it.meta.title || it.slug}</div>
                <div className="flex items-center justify-between gap-2 text-[0.65625rem] text-muted-foreground font-mono">
                  <span>{it.meta.scheduledFor ?? 'No date'}</span>
                  <div className="flex items-center gap-2">
                    {typeof it.meta.viewCount === 'number' && it.meta.viewCount > 0 && (
                      <span>{it.meta.viewCount.toLocaleString()} views</span>
                    )}
                    {it.meta.publishedUrl && (
                      <a
                        href={it.meta.publishedUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open on YouTube"
                        className="text-foreground hover:opacity-75 inline-flex items-center"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {onOpenItem && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenItem(it);
                        }}
                        className="text-foreground underline cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
