import { useRouterState } from '@tanstack/react-router';
import { FolderOpen, RefreshCw, Search } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Tooltip } from '@/components/ui/Tooltip';

/** Crisp Vercel/Supabase-style top header with live breadcrumb, Command Palette trigger & 2-way sync pill */
export function TopBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { scan, busy, watchingLive, connectFolder, rescan } = useWorkspace();
  const crumbs = buildBreadcrumbs(pathname);

  return (
    <header className="h-12 shrink-0 px-5 border-b border-white/[0.08] bg-[#0a0a0b]/90 backdrop-blur-sm flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 text-xs min-w-0">
        {crumbs.map((c, idx) => (
          <span key={idx} className="flex items-center gap-2 min-w-0">
            {idx > 0 && <span className="text-white/20">/</span>}
            <span className={idx === crumbs.length - 1 ? 'text-white font-medium truncate' : 'text-ink-muted truncate'}>
              {c}
            </span>
          </span>
        ))}
      </div>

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

        {scan && (
          <Tooltip content={watchingLive ? 'Real-time 2-way folder watcher active' : 'Click Rescan to refresh'} side="bottom">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-medium text-emerald-300">
              <span className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${watchingLive ? 'animate-pulse' : ''}`} />
              {watchingLive ? 'Live Sync' : `${scan.channels.length} ch`}
            </span>
          </Tooltip>
        )}

        {scan && (
          <Tooltip content="Rescan connected folder" side="bottom">
            <button
              type="button"
              disabled={busy}
              onClick={() => void rescan()}
              aria-label="Rescan folder"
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

function buildBreadcrumbs(pathname: string): string[] {
  if (pathname === '/' || pathname === '') return ['ChannelDesk', 'Overview'];
  if (pathname.startsWith('/channels')) return ['ChannelDesk', 'Channels'];
  if (pathname.startsWith('/tools')) return ['ChannelDesk', 'Tools'];
  if (pathname.startsWith('/settings')) return ['ChannelDesk', 'Folders'];
  if (pathname.startsWith('/items/')) {
    const parts = pathname.split('/').filter(Boolean);
    return ['ChannelDesk', parts[1] ?? 'channel', parts[2] ?? 'item', parts[3] ?? 'details'];
  }
  return ['ChannelDesk'];
}
