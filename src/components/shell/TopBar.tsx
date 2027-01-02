import { Link, useRouterState } from '@tanstack/react-router';
import { ChevronRight, FolderOpen, Menu, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { useWorkspace } from '@/app/WorkspaceContext';
import { useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { isTauriRuntime } from '@/lib/storageAdapter';
import type { ContentKind } from '@/lib/schemas';

interface Crumb {
  label: string;
  to?: string;
  search?: Record<string, string | undefined>;
}

export function TopBar({
  onOpenPalette,
  onOpenMobileMenu,
}: {
  onOpenPalette: () => void;
  onOpenMobileMenu: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { mode, toggleMode } = useTheme();
  const { scan, busy, watchingLive, inTauri, webFsSupported, connectFolder, rescan } = useWorkspace();
  const { openDesktopOnly } = useDesktopOnly();
  const crumbs = buildBreadcrumbs(pathname);
  const canConnect = inTauri || webFsSupported;

  return (
    <header className="h-12 shrink-0 px-3 md:px-4 border-b border-border/75 bg-background/72 flex items-center justify-between gap-2 md:gap-4 min-w-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden w-8 h-8 shrink-0 rounded-md border border-border bg-card hover:bg-accent text-foreground flex items-center justify-center cursor-pointer"
        >
          <Menu className="w-4 h-4 shrink-0" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs min-w-0 overflow-hidden">
          {crumbs.map((c, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <span key={`${c.label}-${idx}`} className={`flex items-center gap-1 min-w-0 ${!isLast && crumbs.length > 2 ? 'hidden sm:flex' : ''}`}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />}
                {!isLast && c.to ? (
                  <Link
                    to={c.to as '/'}
                    search={c.search as never}
                    className="h-7 px-1.5 rounded-md inline-flex items-center text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors truncate cursor-pointer"
                  >
                    {c.label}
                  </Link>
                ) : (
                  <span className={`px-1.5 truncate ${isLast ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                    {c.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      {/* Uniform h-8 Right Toolbar */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Tooltip content="Quick search & jump to any channel or video" shortcut="Ctrl+K" side="bottom">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden md:inline-flex h-8 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-xs text-muted-foreground hover:text-foreground items-center gap-2 cursor-pointer transition-colors"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>Search...</span>
            <kbd className="px-1 py-px rounded-sm bg-secondary border border-border text-[0.59375rem] font-mono">Ctrl+K</kbd>
          </button>
        </Tooltip>

        {!inTauri ? (
          <Tooltip content="Web version. Desktop App unlocks live folder sync and direct YouTube importing." side="bottom">
            <span className="hidden lg:inline-flex h-8 items-center gap-1.5 px-2.5 rounded-md bg-secondary/70 border border-border text-[0.6875rem] font-medium text-muted-foreground">
              Web
            </span>
          </Tooltip>
        ) : (
          scan && (
            <Tooltip content={watchingLive ? 'Changes in your folder sync automatically' : 'Click Refresh to check for new files'} side="bottom">
              <span className="hidden sm:inline-flex h-8 items-center gap-1.5 px-2.5 rounded-md bg-secondary/70 border border-border text-[0.6875rem] font-medium text-foreground">
                <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${watchingLive ? 'animate-pulse' : ''}`} />
                {watchingLive ? 'Live Sync' : `${scan.channels.length} ch`}
              </span>
            </Tooltip>
          )
        )}

        <IconButton
          tooltip={mode === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
          onClick={toggleMode}
          className="h-8 w-8 shrink-0 border border-border bg-card text-foreground"
        >
          {mode === 'dark' ? <Sun className="w-3.5 h-3.5 shrink-0" /> : <Moon className="w-3.5 h-3.5 shrink-0" />}
        </IconButton>

        {scan && (
          <IconButton
            tooltip="Refresh connected folder"
            disabled={busy}
            onClick={() => void rescan()}
            className="h-8 w-8 shrink-0 border border-border bg-card text-foreground"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} />
          </IconButton>
        )}

        <Tooltip
          content={
            !canConnect
              ? 'Desktop App required on this browser to connect local folders'
              : scan
                ? 'Switch connected folder'
                : 'Connect a local or cloud drive folder'
          }
          side="bottom"
        >
          <button
            type="button"
            disabled={busy}
            aria-label={scan ? 'Switch connected folder' : 'Connect folder'}
            onClick={() => {
              if (!canConnect) {
                openDesktopOnly(
                  'Connect Local Folder',
                  'This browser does not support direct local folder editing. Use Chrome, Edge, or Brave on desktop, or download the free ChannelDesk Windows Desktop App.',
                );
                return;
              }
              void connectFolder();
            }}
            className={`h-8 px-2.5 sm:px-3 rounded-md border border-border bg-card hover:bg-accent text-xs font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition-colors ${
              !canConnect ? 'opacity-55' : ''
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
            <span className="hidden sm:inline">{scan ? 'Switch' : 'Connect'}</span>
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
