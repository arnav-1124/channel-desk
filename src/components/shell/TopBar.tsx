import { Link, useRouterState } from '@tanstack/react-router';
import { FolderOpen, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { useWorkspace } from '@/app/WorkspaceContext';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { isTauriRuntime } from '@/lib/storageAdapter';
import type { ContentKind } from '@/lib/schemas';

interface Crumb {
  label: string;
  to?: string;
  search?: Record<string, string | undefined>;
}

export function TopBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { mode, toggleMode } = useTheme();
  const { scan, busy, watchingLive, inTauri, connectFolder, rescan } = useWorkspace();
  const crumbs = buildBreadcrumbs(pathname);

  return (
    <header className="h-12 shrink-0 px-5 border-b border-border bg-background flex items-center justify-between gap-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
        {crumbs.map((c, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <span key={`${c.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
              {idx > 0 && <span className="text-muted-foreground/50">/</span>}
              {!isLast && c.to ? (
                <Link
                  to={c.to as '/'}
                  search={c.search as never}
                  className="text-muted-foreground hover:text-foreground transition-colors truncate cursor-pointer"
                >
                  {c.label}
                </Link>
              ) : (
                <span className={isLast ? 'text-foreground font-medium truncate' : 'text-muted-foreground truncate'}>
                  {c.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        <Tooltip content="Quick search & jump to any channel or video" shortcut="Ctrl+K" side="bottom">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden md:inline-flex h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] text-muted-foreground items-center gap-2 cursor-pointer"
          >
            <Search className="w-3 h-3 text-sky-500" />
            <span>Search...</span>
            <kbd className="px-1 py-px rounded-sm bg-secondary border border-border text-[0.59375rem] font-mono">Ctrl+K</kbd>
          </button>
        </Tooltip>

        {!inTauri ? (
          <Tooltip content="Browser preview — Desktop App unlocks live folder sync and YouTube importing" side="bottom">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary border border-border text-[0.625rem] font-medium text-foreground">
              Web Mode
            </span>
          </Tooltip>
        ) : (
          scan && (
            <Tooltip content={watchingLive ? 'Changes in your folder sync automatically' : 'Click Refresh to check for new files'} side="bottom">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary border border-border text-[0.625rem] font-medium text-foreground">
                <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${watchingLive ? 'animate-pulse' : ''}`} />
                {watchingLive ? 'Live Sync' : `${scan.channels.length} ch`}
              </span>
            </Tooltip>
          )
        )}

        {/* Global Light / Dark Mode Toggle */}
        <IconButton
          tooltip={mode === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
          onClick={toggleMode}
          className="h-7 w-7 shrink-0 border border-border bg-card"
        >
          {mode === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />}
        </IconButton>

        {scan && (
          <IconButton
            tooltip="Refresh connected folder"
            disabled={busy}
            onClick={() => void rescan()}
            className="h-7 w-7 shrink-0 border border-border bg-card"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${busy ? 'animate-spin' : ''}`} />
          </IconButton>
        )}

        <Tooltip content={scan ? 'Switch connected folder' : 'Connect a local or cloud drive folder'} side="bottom">
          <button
            type="button"
            disabled={busy}
            onClick={() => void connectFolder()}
            className="h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
            <span>{scan ? 'Switch' : 'Connect'}</span>
          </button>
        </Tooltip>
      </div>
    </header>
  );
}

function buildBreadcrumbs(pathname: string): Crumb[] {
  const home: Crumb = { label: 'ChannelDesk', to: isTauriRuntime() ? '/' : '/dashboard' };
  if (pathname === '/' || pathname === '' || pathname === '/dashboard') return [home, { label: 'Dashboard' }];
  if (pathname.startsWith('/content')) return [home, { label: 'Content Board' }];
  if (pathname.startsWith('/channels')) return [home, { label: 'Channels' }];
  if (pathname.startsWith('/tools')) return [home, { label: 'Tools' }];
  if (pathname.startsWith('/settings')) return [home, { label: 'Folders' }];
  if (pathname.startsWith('/theme')) return [home, { label: 'Appearance' }];
  if (pathname.startsWith('/transparency')) return [home, { label: 'How It Works' }];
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
