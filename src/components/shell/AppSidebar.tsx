import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from '@tanstack/react-router';
import {
  FolderCog,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Puzzle,
  ShieldCheck,
  Tv,
  Wrench,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { Tooltip } from '@/components/ui/Tooltip';
import { BrowserHelperDialog } from '@/features/tools/BrowserHelperDialog';
import { getAppVersion } from '@/lib/appUpdater';
import { isTauriRuntime } from '@/lib/storageAdapter';
import { getExtensionStatus, subscribeExtensionStatus } from '@/lib/ytExtensionBridge';
import { formatDisplayPath } from '@/lib/utils';

const STORAGE_WIDTH = 'channeldesk.sidebar.width';
const STORAGE_COLLAPSED = 'channeldesk.sidebar.collapsed';
const DEFAULT_WIDTH = 232;
const MIN_WIDTH = 188;
const MAX_WIDTH = 360;
const COLLAPSED_WIDTH = 56;

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, iconColor: 'text-sky-500' },
  { to: '/content', label: 'Content Board', icon: KanbanSquare, iconColor: 'text-violet-500' },
  { to: '/channels', label: 'Channels', icon: Tv, iconColor: 'text-rose-500' },
  { to: '/tools', label: 'Tools', icon: Wrench, iconColor: 'text-amber-500' },
  { to: '/settings', label: 'Folders', icon: FolderCog, iconColor: 'text-emerald-500' },
] as const;

const SYSTEM_ITEMS = [
  { to: '/theme', label: 'Appearance', tip: 'Theme Studio — colors, fonts, radius & tweakcn import', icon: Palette, iconColor: 'text-fuchsia-500' },
  { to: '/transparency', label: 'How It Works', tip: 'Privacy, offline features & internet lookups', icon: ShieldCheck, iconColor: 'text-cyan-500' },
] as const;

function readSavedWidth(): number {
  try {
    const val = Number(window.localStorage.getItem(STORAGE_WIDTH));
    if (Number.isFinite(val) && val >= MIN_WIDTH && val <= MAX_WIDTH) return val;
  } catch { /* noop */ }
  return DEFAULT_WIDTH;
}

function readSavedCollapsed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_COLLAPSED) === '1';
  } catch {
    return false;
  }
}

export function AppSidebar({
  mobileOpen = false,
  onCloseMobile = () => {},
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const { scan, webFsSupported, connectFolder } = useWorkspace();
  const { openDesktopOnly } = useDesktopOnly();
  const inTauri = isTauriRuntime();
  const canConnect = inTauri || webFsSupported;
  const appVersion = getAppVersion();
  const dashboardRoute = inTauri ? '/' : '/dashboard';
  const [width, setWidth] = useState<number>(readSavedWidth);
  const [collapsed, setCollapsed] = useState<boolean>(readSavedCollapsed);
  const [dragging, setDragging] = useState(false);
  const [helperOpen, setHelperOpen] = useState(false);
  const ext = useSyncExternalStore(
    subscribeExtensionStatus,
    getExtensionStatus,
    () => ({ connected: false, version: null }),
  );
  const startXRef = useRef(0);
  const startWidthRef = useRef(width);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try { window.localStorage.setItem(STORAGE_COLLAPSED, next ? '1' : '0'); } catch { /* noop */ }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleCollapsed]);

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    startXRef.current = e.clientX;
    startWidthRef.current = collapsed ? DEFAULT_WIDTH : width;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const raw = startWidthRef.current + (ev.clientX - startXRef.current);
      if (raw < 130) {
        setCollapsed(true);
        try { window.localStorage.setItem(STORAGE_COLLAPSED, '1'); } catch { /* noop */ }
        return;
      }
      setCollapsed(false);
      setWidth(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, raw)));
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  useEffect(() => {
    if (dragging) return;
    try {
      window.localStorage.setItem(STORAGE_WIDTH, String(Math.round(width)));
      window.localStorage.setItem(STORAGE_COLLAPSED, collapsed ? '1' : '0');
    } catch { /* noop */ }
  }, [dragging, width, collapsed]);

  const effectiveWidth = collapsed ? COLLAPSED_WIDTH : width;
  const displayRoot = scan ? formatDisplayPath(scan.rootPath) : '';

  const handleFolderClick = () => {
    if (!canConnect) {
      openDesktopOnly(
        'Connect Local Folder',
        'This browser does not support direct local folder editing. Use Chrome/Edge/Brave on desktop or download the free ChannelDesk Windows Desktop App.',
      );
      return;
    }
    void connectFolder();
  };

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}
      <aside
        aria-label="Primary Sidebar"
        data-collapsed={collapsed ? 'true' : 'false'}
        style={{ width: mobileOpen ? DEFAULT_WIDTH : effectiveWidth }}
        className={`h-full bg-sidebar border-r border-sidebar-border flex flex-col select-none ${
          mobileOpen
            ? 'fixed inset-y-0 left-0 z-50 shadow-2xl flex md:relative md:shadow-none md:z-auto'
            : 'hidden md:flex md:relative md:shrink-0'
        } ${dragging ? '' : 'transition-[width] duration-150 ease-out'}`}
      >
        {/* Brand + Collapse / Mobile Close Toggle */}
        <div className={`h-12 border-b border-sidebar-border flex items-center ${collapsed && !mobileOpen ? 'justify-center px-1.5' : 'justify-between px-3'}`}>
          {(!collapsed || mobileOpen) && (
            <Link to="/" onClick={onCloseMobile} className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-md bg-primary text-primary-foreground font-bold text-[0.625rem] flex items-center justify-center shrink-0">
                CD
              </div>
              <span className="text-[0.8125rem] font-semibold tracking-tight text-foreground truncate">ChannelDesk</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="md:hidden w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} shortcut="Ctrl+B" side="right">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:flex w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent items-center justify-center cursor-pointer transition-colors"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </Tooltip>
        </div>

      {/* Primary Workspace Nav */}
      <nav className="p-2 flex flex-col gap-0.5">
        {!collapsed && (
          <div className="px-2.5 pt-1 pb-1.5 text-[0.625rem] font-medium uppercase tracking-wider text-muted-foreground">
            Workspace
          </div>
        )}
        {NAV_ITEMS.map(({ to, label, icon: Icon, iconColor }) => {
          const targetTo = to === '/' ? dashboardRoute : to;
          const badge = to === '/channels' && scan ? scan.channels.length : null;
          return (
            <Tooltip key={to} content={badge !== null ? `${label} (${badge})` : label} side="right" disabled={!collapsed}>
              <Link
                to={targetTo}
                activeOptions={{ exact: targetTo === '/' }}
                className={`group flex items-center rounded-md text-xs text-sidebar-foreground/85 hover:bg-accent hover:text-accent-foreground transition-colors [&.active]:bg-accent [&.active]:text-accent-foreground [&.active]:font-medium ${
                  collapsed ? 'h-9 justify-center px-0' : 'h-8 justify-between px-2.5'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>
                {!collapsed && badge !== null && (
                  <span className="text-[0.625rem] px-1.5 py-px rounded-sm bg-secondary text-muted-foreground tabular-nums">
                    {badge}
                  </span>
                )}
              </Link>
            </Tooltip>
          );
        })}
      </nav>

      {/* Live Channels Quick List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 border-t border-sidebar-border">
        {!collapsed ? (
          <>
            <div className="px-2.5 pb-1.5 text-[0.625rem] font-medium uppercase tracking-wider text-muted-foreground">
              My Channels
            </div>
            {scan && scan.channels.length > 0 ? (
              <div className="space-y-0.5">
                {scan.channels.map((ch) => {
                  const count = scan.items.filter((i) => i.channelSlug === ch.slug && !i.meta.archived).length;
                  return (
                    <Tooltip key={ch.slug} content={`Open ${ch.name} on Content Board`} side="right">
                      <Link
                        to="/content"
                        search={{ channel: ch.slug, kind: undefined }}
                        className="h-7 px-2.5 rounded-md flex items-center justify-between gap-2 text-[0.71875rem] text-sidebar-foreground/80 hover:bg-accent hover:text-accent-foreground transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          <span className="truncate">{ch.name}</span>
                        </span>
                        <span className="text-[0.625rem] text-muted-foreground tabular-nums shrink-0">{count}</span>
                      </Link>
                    </Tooltip>
                  );
                })}
              </div>
            ) : (
              <p className="px-2.5 text-[0.6875rem] text-muted-foreground leading-snug">No channels yet.</p>
            )}
          </>
        ) : (
          scan && scan.channels.length > 0 && (
            <div className="flex flex-col items-center gap-1.5 pt-1">
              {scan.channels.slice(0, 6).map((ch) => (
                <Tooltip key={ch.slug} content={ch.name} side="right">
                  <Link
                    to="/content"
                    search={{ channel: ch.slug, kind: undefined }}
                    className="w-8 h-8 shrink-0 rounded-md bg-secondary hover:bg-accent text-[0.625rem] font-semibold text-foreground flex items-center justify-center border border-border"
                  >
                    {ch.name.slice(0, 2).toUpperCase()}
                  </Link>
                </Tooltip>
              ))}
            </div>
          )
        )}
      </div>

      {/* Separate Bottom System Section (Appearance, How It Works, Browser Helper) */}
      <nav aria-label="App Settings" className="p-2 border-t border-sidebar-border flex flex-col gap-0.5">
        {!inTauri && (
          <Tooltip content="Simple guide: download & add the free browser helper extension" side="right">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                setHelperOpen(true);
              }}
              className={`group flex items-center rounded-md text-xs text-sidebar-foreground/85 hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer ${
                collapsed && !mobileOpen ? 'h-9 justify-center px-0' : 'h-8 justify-between px-2.5'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Puzzle className="w-4 h-4 shrink-0 text-sky-500" />
                {(!collapsed || mobileOpen) && <span className="truncate">Browser Helper</span>}
              </span>
              {(!collapsed || mobileOpen) && (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    ext.connected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
              )}
            </button>
          </Tooltip>
        )}
        {SYSTEM_ITEMS.map(({ to, label, tip, icon: Icon, iconColor }) => (
          <Tooltip key={to} content={tip} side="right">
            <Link
              to={to}
              className={`group flex items-center rounded-md text-xs text-sidebar-foreground/85 hover:bg-accent hover:text-accent-foreground transition-colors [&.active]:bg-accent [&.active]:text-accent-foreground [&.active]:font-medium ${
                collapsed ? 'h-9 justify-center px-0' : 'h-8 gap-2.5 px-2.5'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          </Tooltip>
        ))}
      </nav>

      {/* Connected Drive Footer */}
      <div className={`border-t border-sidebar-border ${collapsed ? 'p-2 flex justify-center' : 'p-2.5 space-y-1.5'}`}>
        {collapsed ? (
          <Tooltip content={scan ? `Folder: ${displayRoot}` : 'Connect folder'} side="right">
            <button
              type="button"
              onClick={handleFolderClick}
              aria-label="Connect or switch folder"
              className={`w-8 h-8 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer ${!canConnect ? 'opacity-50' : ''}`}
            >
              <FolderOpen className="w-4 h-4 text-amber-500" />
            </button>
          </Tooltip>
        ) : (
          <>
            <Tooltip content={scan ? `${displayRoot} — click to switch folder` : canConnect ? 'Click to connect a folder' : 'Desktop App required on this browser'} side="top">
              <button
                type="button"
                onClick={handleFolderClick}
                className={`w-full px-2 py-1.5 rounded-md bg-secondary/60 hover:bg-accent border border-border flex items-center gap-2 text-left cursor-pointer transition-colors ${!canConnect ? 'opacity-55' : ''}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${scan ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span className="font-mono text-[0.625rem] text-foreground truncate flex-1">
                  {scan ? displayRoot : 'Connect folder...'}
                </span>
              </button>
            </Tooltip>
            <div className="px-1 flex items-center justify-between text-[0.59375rem] text-muted-foreground">
              <Tooltip content="Open Folders & Check for Updates" side="top">
                <Link to="/settings" className="font-mono hover:text-foreground transition-colors">
                  v{appVersion} · Updates
                </Link>
              </Tooltip>
              <span className="font-mono opacity-80">Ctrl+B</span>
            </div>
          </>
        )}
      </div>

      {/* Drag-to-Resize Handle */}
      <Tooltip content="Drag to resize · Double-click to reset" side="right">
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          onPointerDown={handleResizeStart}
          onDoubleClick={() => {
            setCollapsed(false);
            setWidth(DEFAULT_WIDTH);
          }}
          className="hidden md:block absolute top-0 -right-[3px] w-[6px] h-full z-30 cursor-col-resize group"
        >
          <div className={`mx-auto w-[2px] h-full transition-colors ${dragging ? 'bg-foreground/60' : 'bg-transparent group-hover:bg-foreground/25'}`} />
        </div>
      </Tooltip>
    </aside>
    {!inTauri && <BrowserHelperDialog open={helperOpen} onOpenChange={setHelperOpen} />}
    </>
  );
}
