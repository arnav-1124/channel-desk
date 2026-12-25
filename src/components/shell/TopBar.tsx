import { Link, useRouterState } from '@tanstack/react-router';
import { FolderOpen, RefreshCw, Search } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Tooltip } from '@/components/ui/Tooltip';
import type { ContentKind } from '@/lib/schemas';

interface Crumb {
  label: string;
  to?: string;
  search?: Record<string, string | undefined>;
}

/** Crisp Vercel/Supabase-style top header with clickable breadcrumbs, Command Palette trigger & live sync pill */
export function TopBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { scan, busy, watchingLive, inTauri, connectFolder, rescan } = useWorkspace();
  const crumbs = buildBreadcrumbs(pathname);

  return (
    <header className="h-12 shrink-0 px-5 border-b border-white/[0.08] bg-[#0a0a0b]/90 backdrop-blur-sm flex items-center justify-between gap-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
        {crumbs.map((c, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <span key={`${c.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
              {idx > 0 && <span className="text-white/20">/</span>}
              {!isLast && c.to ? (
                <Link
                  to={c.to as '/'}
                  search={c.search as never}
                  className="text-ink-muted hover:text-white transition-colors truncate cursor-pointer"
                >
                  {c.label}
                </Link>
              ) : (
                <span className={isLast ? 'text-white font-medium truncate' : 'text-ink-muted truncate'}>
                  {c.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden md:inline-flex h-7 px-2.5 rounded-md border border-white/[0.08] bg-surface hover:bg-white/[0.06] text-[11px] text-ink-muted items-center gap-2 cursor-pointer"
        >
          <Search className="w-3 h-3" />
          <span>Search...</span>
          <kbd className="px-1 py-px rounded bg-white/[0.06] border border-white/[0.08] text-[9.5px] font-mono">Ctrl+K</kbd>
        </button>

        {!inTauri ? (
          <Tooltip content="Running in browser preview — Desktop App unlocks live folder sync and YouTube importing" side="bottom">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-medium text-amber-200">
              Web Mode
            </span>
          </Tooltip>
        ) : (
          scan && (
            <Tooltip content={watchingLive ? 'Changes on your computer sync automatically' : 'Click Refresh to check for new files'} side="bottom">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-medium text-emerald-300">
                <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${watchingLive ? 'animate-pulse' : ''}`} />
                {watchingLive ? 'Live Sync' : `${scan.channels.length} ch`}
              </span>
            </Tooltip>
          )
        )}

        {scan && (
          <Tooltip content="Refresh folder" side="bottom">
            <button
              type="button"
              disabled={busy}
              onClick={() => void rescan()}
              aria-label="Refresh folder"
              className="h-7 w-7 rounded-md border border-white/[0.08] bg-surface hover:bg-white/[0.06] text-ink-secondary hover:text-white flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            </button>
          </Tooltip>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => void connectFolder()}
          className="h-7 px-2.5 rounded-md border border-white/[0.1] bg-surface hover:bg-white/[0.07] text-[11px] font-medium text-ink-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <FolderOpen className="w-3.5 h-3.5 text-ink-secondary" />
          <span>{scan ? 'Switch' : 'Connect'}</span>
        </button>
      </div>
    </header>
  );
}

function buildBreadcrumbs(pathname: string): Crumb[] {
  const home: Crumb = { label: 'ChannelDesk', to: '/' };
  if (pathname === '/' || pathname === '') return [home, { label: 'Dashboard' }];
  if (pathname.startsWith('/content')) return [home, { label: 'Content Board' }];
  if (pathname.startsWith('/channels')) return [home, { label: 'Channels' }];
  if (pathname.startsWith('/tools')) return [home, { label: 'Tools' }];
  if (pathname.startsWith('/settings')) return [home, { label: 'Folders' }];
  if (pathname.startsWith('/items/')) {
    const parts = pathname.split('/').filter(Boolean);
    const channelSlug = parts[1] ?? '';
    const kind = parts[2] as ContentKind | undefined;
    const itemSlug = parts[3] ?? 'item';
    return [
      home,
      { label: channelSlug || 'Channel', to: '/channels', search: { channel: channelSlug, tab: undefined } },
      { label: kind ?? 'content', to: '/content', search: { channel: channelSlug, kind } },
      { label: itemSlug },
    ];
  }
  return [home];
}
