import { Link, useRouterState } from '@tanstack/react-router';
import { FolderOpen, Menu, Moon, RefreshCw, Search, Sun } from 'lucide-react';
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
    <header className="h-12 shrink-0 px-3 md:px-5 border-b border-border bg-background flex items-center justify-between gap-2 md:gap-4 min-w-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden w-8 h-8 shrink-0 rounded-md border border-border bg-card hover:bg-accent text-foreground flex items-center justify-center cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0 overflow-hidden">
          {crumbs.map((c, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <span key={`${c.label}-${idx}`} className={`flex items-center gap-1.5 min-w-0 ${!isLast && crumbs.length > 2 ? 'hidden sm:flex' : ''}`}>
                {idx > 0 && <span className="text-muted-foreground/50 shrink-0">/</span>}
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
      </div>

      <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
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
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary border border-border text-[0.625rem] font-medium text-foreground">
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
                  'This browser does not support direct local folder editing. Use Chrome/Edge/Brave on desktop or download the free ChannelDesk Windows Desktop App.',
                );
                return;
              }
              void connectFolder();
            }}
            className={`h-7 px-2 sm:px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.6875rem] font-medium text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
              !canConnect ? 'opacity-55' : ''
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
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
