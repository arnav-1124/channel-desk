import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  FolderCog,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Tv,
  Wrench,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Tooltip } from '@/components/ui/Tooltip';

const STORAGE_WIDTH = 'channeldesk.sidebar.width';
const STORAGE_COLLAPSED = 'channeldesk.sidebar.collapsed';
const DEFAULT_WIDTH = 232;
const MIN_WIDTH = 188;
const MAX_WIDTH = 360;
const COLLAPSED_WIDTH = 56;

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/content', label: 'Content Board', icon: KanbanSquare },
  { to: '/channels', label: 'Channels', icon: Tv },
  { to: '/tools', label: 'Tools', icon: Wrench },
  { to: '/settings', label: 'Folders', icon: FolderCog },
] as const;

function readSavedWidth(): number {
  try {
    const val = Number(window.localStorage.getItem(STORAGE_WIDTH));
    if (Number.isFinite(val) && val >= MIN_WIDTH && val <= MAX_WIDTH) return val;
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_WIDTH;
}

function readSavedCollapsed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_COLLAPSED) === '1';
  } catch {
    return false;
  }
}

/**
 * Vercel/Supabase-grade desktop sidebar:
 * - Smooth drag-to-resize (188px–360px) with double-click reset
 * - Collapse/expand icon rail (56px) + Ctrl/Cmd+B shortcut
 * - Radix dark tooltips when collapsed + live channel quick-list
 */
export function AppSidebar() {
  const { scan, connectFolder } = useWorkspace();
  const [width, setWidth] = useState<number>(readSavedWidth);
  const [collapsed, setCollapsed] = useState<boolean>(readSavedCollapsed);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(width);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try { window.localStorage.setItem(STORAGE_COLLAPSED, next ? '1' : '0'); } catch { /* noop */ }
      return next;
    });
  }, []);

  // Global Ctrl+B / Cmd+B shortcut to toggle sidebar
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
      const delta = ev.clientX - startXRef.current;
      const raw = startWidthRef.current + delta;
      // Snap collapsed when dragged very narrow (< 130px)
      if (raw < 130) {
        setCollapsed(true);
        try { window.localStorage.setItem(STORAGE_COLLAPSED, '1'); } catch { /* noop */ }
        return;
      }
      const clamped = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, raw));
      setCollapsed(false);
      setWidth(clamped);
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Persist final width whenever drag finishes
  useEffect(() => {
    if (dragging) return;
    try {
      window.localStorage.setItem(STORAGE_WIDTH, String(Math.round(width)));
      window.localStorage.setItem(STORAGE_COLLAPSED, collapsed ? '1' : '0');
    } catch { /* noop */ }
  }, [dragging, width, collapsed]);

  const resetWidth = () => {
    setCollapsed(false);
    setWidth(DEFAULT_WIDTH);
  };

  const effectiveWidth = collapsed ? COLLAPSED_WIDTH : width;

  return (
    <aside
      aria-label="Primary Sidebar"
      data-collapsed={collapsed ? 'true' : 'false'}
      style={{ width: effectiveWidth }}
      className={`relative shrink-0 h-full bg-[#0d0d0f] border-r border-white/[0.08] flex flex-col select-none ${
        dragging ? '' : 'transition-[width] duration-150 ease-out'
      }`}
    >
      {/* Brand + Collapse Toggle */}
      <div className={`h-12 border-b border-white/[0.08] flex items-center ${collapsed ? 'justify-center px-1.5' : 'justify-between px-3'}`}>
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-white text-black font-bold text-[10px] flex items-center justify-center shrink-0">
              CD
            </div>
            <span className="text-[13px] font-semibold tracking-tight text-white truncate">ChannelDesk</span>
          </Link>
        )}

        <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} shortcut="Ctrl+B" side="right">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-7 h-7 rounded-md text-ink-muted hover:text-white hover:bg-white/[0.07] flex items-center justify-center cursor-pointer transition-colors"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </Tooltip>
      </div>

      {/* Primary Navigation */}
      <nav className="p-2 flex flex-col gap-0.5">
        {!collapsed && (
          <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
            Workspace
          </div>
        )}
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const badge = to === '/channels' && scan ? scan.channels.length : null;
          return (
            <Tooltip key={to} content={badge !== null ? `${label} (${badge})` : label} side="right" disabled={!collapsed}>
              <Link
                to={to}
                activeOptions={{ exact: to === '/' }}
                className={`group flex items-center rounded-md text-xs text-ink-secondary hover:bg-white/[0.05] hover:text-white transition-colors [&.active]:bg-white/[0.08] [&.active]:text-white [&.active]:font-medium ${
                  collapsed ? 'h-9 justify-center px-0' : 'h-8 justify-between px-2.5'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>
                {!collapsed && badge !== null && (
                  <span className="text-[10px] px-1.5 py-px rounded bg-white/[0.06] text-ink-muted tabular-nums">
                    {badge}
                  </span>
                )}
              </Link>
            </Tooltip>
          );
        })}
      </nav>

      {/* Live Channels Quick List (Supabase/Vercel project list feel) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 border-t border-white/[0.06]">
        {!collapsed ? (
          <>
            <div className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              Channels
            </div>
            {scan && scan.channels.length > 0 ? (
              <div className="space-y-0.5">
                {scan.channels.map((ch) => {
                  const count = scan.items.filter((i) => i.channelSlug === ch.slug).length;
                  return (
                    <Link
                      key={ch.slug}
                      to="/content"
                      search={{ channel: ch.slug, kind: undefined }}
                      className="h-7 px-2.5 rounded-md flex items-center justify-between gap-2 text-[11.5px] text-ink-secondary hover:bg-white/[0.05] hover:text-white transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 shrink-0" />
                        <span className="truncate">{ch.name}</span>
                      </span>
                      <span className="text-[10px] text-ink-muted tabular-nums shrink-0">{count}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="px-2.5 text-[11px] text-ink-muted leading-snug">
                No channels yet.
              </p>
            )}
          </>
        ) : (
          scan && scan.channels.length > 0 && (
            <div className="flex flex-col items-center gap-1.5 pt-1">
              {scan.channels.slice(0, 6).map((ch) => (
                <Tooltip key={ch.slug} content={ch.name} side="right">
                  <Link
                    to="/channels"
                    className="w-8 h-8 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[10px] font-semibold text-ink-primary flex items-center justify-center border border-white/[0.06]"
                  >
                    {ch.name.slice(0, 2).toUpperCase()}
                  </Link>
                </Tooltip>
              ))}
            </div>
          )
        )}
      </div>

      {/* Connected Drive Footer */}
      <div className={`border-t border-white/[0.08] ${collapsed ? 'p-2 flex justify-center' : 'p-2.5 space-y-1.5'}`}>
        {collapsed ? (
          <Tooltip content={scan ? `Root: ${scan.rootPath}` : 'Connect folder'} side="right">
            <button
              type="button"
              onClick={() => void connectFolder()}
              aria-label="Connect or switch folder"
              className="w-8 h-8 rounded-md text-ink-muted hover:text-white hover:bg-white/[0.07] flex items-center justify-center cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
            </button>
          </Tooltip>
        ) : (
          <>
            <Tooltip content={scan?.rootPath ?? 'Click to connect a root folder'} side="top">
              <button
                type="button"
                onClick={() => void connectFolder()}
                className="w-full px-2 py-1.5 rounded-md bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] flex items-center gap-2 text-left cursor-pointer transition-colors"
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${scan ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <span className="font-mono text-[10px] text-ink-secondary truncate flex-1">
                  {scan ? scan.rootPath : 'Connect folder...'}
                </span>
              </button>
            </Tooltip>
            <div className="px-1 flex items-center justify-between text-[9.5px] text-ink-muted">
              <span>Saved on your PC</span>
              <span className="font-mono opacity-75">Ctrl+B</span>
            </div>
          </>
        )}
      </div>

      {/* Drag-to-Resize Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        onPointerDown={handleResizeStart}
        onDoubleClick={resetWidth}
        className={`absolute top-0 -right-[3px] w-[6px] h-full z-30 cursor-col-resize group`}
      >
        <div
          className={`mx-auto w-[2px] h-full transition-colors ${
            dragging ? 'bg-white/60' : 'bg-transparent group-hover:bg-white/30'
          }`}
        />
      </div>
    </aside>
  );
}
