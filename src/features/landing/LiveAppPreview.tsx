import { useState } from 'react';
import {
  FolderCog,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
  Moon,
  Palette,
  PanelLeftClose,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Tv,
  Wrench,
} from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { getAppVersion } from '@/lib/appUpdater';
import {
  PreviewBoardView,
  PreviewDashboardView,
  PreviewFoldersView,
  PreviewToolsView,
  PreviewWatchlistView,
} from './PreviewViews';

type PreviewTab = 'dashboard' | 'board' | 'channels' | 'tools' | 'folders';

const WORKSPACE_TABS: Array<{ id: PreviewTab; label: string; icon: typeof LayoutDashboard; color: string; badge?: string }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-sky-500' },
  { id: 'board', label: 'Content Board', icon: KanbanSquare, color: 'text-violet-500' },
  { id: 'channels', label: 'Channels', icon: Tv, color: 'text-rose-500', badge: '2' },
  { id: 'tools', label: 'Tools', icon: Wrench, color: 'text-amber-500' },
  { id: 'folders', label: 'Folders', icon: FolderCog, color: 'text-emerald-500' },
];

const TITLES: Record<PreviewTab, string> = {
  dashboard: 'Dashboard',
  board: 'Content Board',
  channels: 'Channels',
  tools: 'Tools',
  folders: 'Folders',
};

export function LiveAppPreview() {
  const [tab, setTab] = useState<PreviewTab>('dashboard');
  const { mode, toggleMode } = useTheme();

  return (
    <div className="relative rounded-2xl border border-border bg-background overflow-hidden shadow-2xl">
      {/* Subtle traveling hairline scan beam across top border */}
      <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] overflow-hidden z-30">
        <div className="w-40 h-full bg-foreground/70 cd-beam-scan" />
      </div>

      {/* Real App Layout Replica */}
      <div className="grid grid-cols-1 md:grid-cols-[224px_1fr] min-h-[480px]">
        {/* Authentic ChannelDesk Left Sidebar */}
        <aside className="border-b md:border-b-0 md:border-r border-sidebar-border bg-sidebar flex flex-col select-none">
          <div className="h-11 px-3 border-b border-sidebar-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-sm bg-primary text-primary-foreground text-[0.5625rem] font-bold flex items-center justify-center shrink-0">
                CD
              </div>
              <span className="text-xs font-semibold tracking-tight text-foreground">ChannelDesk</span>
            </div>
            <PanelLeftClose className="w-3.5 h-3.5 text-muted-foreground" />
          </div>

          <div className="p-2 flex md:flex-col gap-0.5 overflow-x-auto">
            <div className="hidden md:block px-2 pt-1 pb-1 text-[0.59375rem] font-medium uppercase tracking-wider text-muted-foreground">
              Workspace
            </div>
            {WORKSPACE_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`h-8 px-2.5 rounded-md text-xs flex items-center justify-between gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-sidebar-foreground/80 hover:bg-accent/50 hover:text-foreground'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${t.color}`} />
                    <span>{t.label}</span>
                  </span>
                  {t.badge && (
                    <span className="hidden md:inline text-[0.59375rem] px-1.5 py-px rounded-sm bg-secondary text-muted-foreground tabular-nums">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Authentic My Channels Quick List */}
          <div className="hidden md:block flex-1 px-2 py-2 border-t border-sidebar-border space-y-1">
            <div className="px-2 pb-1 text-[0.59375rem] font-medium uppercase tracking-wider text-muted-foreground">
              My Channels
            </div>
            {[
              { name: 'AquaDrop POV', count: 31 },
              { name: 'Raat Ki Kahaniyan', count: 18 },
            ].map((ch) => (
              <div key={ch.name} className="h-6 px-2 flex items-center justify-between text-[0.6875rem] text-muted-foreground">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate">{ch.name}</span>
                </span>
                <span className="text-[0.625rem] tabular-nums">{ch.count}</span>
              </div>
            ))}
          </div>

          {/* Authentic System Links */}
          <div className="hidden md:flex flex-col gap-0.5 p-2 border-t border-sidebar-border text-xs text-muted-foreground">
            <div className="h-7 px-2 flex items-center gap-2"><Palette className="w-3.5 h-3.5 text-fuchsia-500 shrink-0" /> Appearance</div>
            <div className="h-7 px-2 flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-cyan-500 shrink-0" /> How It Works</div>
          </div>

          {/* Authentic Drive Footer */}
          <div className="hidden md:block p-2 border-t border-sidebar-border space-y-1">
            <div className="px-2 py-1.5 rounded-md bg-secondary/60 border border-border flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-mono text-[0.59375rem] text-foreground truncate">G:\My Drive\ChannelDesk-D...</span>
            </div>
            <div className="px-1 flex items-center justify-between text-[0.5625rem] text-muted-foreground font-mono">
              <span>v{getAppVersion()} · Updates</span>
              <span>Ctrl+B</span>
            </div>
          </div>
        </aside>

        {/* Right Side: Authentic TopBar + Live Main Content */}
        <div className="flex flex-col min-w-0">
          <div className="h-11 px-4 border-b border-border bg-background flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[0.71875rem] min-w-0">
              <span className="text-muted-foreground">ChannelDesk</span>
              <span className="text-muted-foreground/50">/</span>
              <span className="font-medium text-foreground truncate">{TITLES[tab]}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="hidden lg:inline-flex h-6 px-2 rounded-md border border-border bg-card text-[0.625rem] text-muted-foreground items-center gap-1.5">
                <Search className="w-3 h-3 text-sky-500" /> Search... <kbd className="font-mono text-[0.5625rem] px-1 rounded-sm bg-secondary border border-border">Ctrl+K</kbd>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary border border-border text-[0.59375rem] font-medium text-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
              <button
                type="button"
                onClick={toggleMode}
                aria-label="Toggle preview theme"
                className="w-6 h-6 shrink-0 rounded-md border border-border bg-card hover:bg-accent flex items-center justify-center cursor-pointer"
              >
                {mode === 'dark' ? <Sun className="w-3 h-3 text-amber-400" /> : <Moon className="w-3 h-3 text-indigo-500" />}
              </button>
              <span className="hidden sm:flex w-6 h-6 shrink-0 rounded-md border border-border bg-card items-center justify-center">
                <RefreshCw className="w-3 h-3 text-cyan-500" />
              </span>
              <span className="hidden sm:inline-flex h-6 px-2 rounded-md border border-border bg-card text-[0.625rem] font-medium text-foreground items-center gap-1">
                <FolderOpen className="w-3 h-3 text-amber-500" /> Switch
              </span>
            </div>
          </div>

          <div className="flex-1 p-4 sm:p-5 bg-background min-w-0">
            {tab === 'dashboard' && <PreviewDashboardView onOpenBoard={() => setTab('board')} />}
            {tab === 'board' && <PreviewBoardView />}
            {tab === 'channels' && <PreviewWatchlistView />}
            {tab === 'tools' && <PreviewToolsView />}
            {tab === 'folders' && <PreviewFoldersView />}
          </div>
        </div>
      </div>
    </div>
  );
}
