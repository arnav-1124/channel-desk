import { useState, type CSSProperties } from 'react';
import {
  FolderCog,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Tv,
  Wrench,
} from 'lucide-react';
import { getAppVersion } from '@/lib/appUpdater';
import {
  PreviewAppearanceView,
  PreviewPrivacyView,
  type PreviewAccent,
} from './PreviewExtraViews';
import {
  PreviewBoardView,
  PreviewDashboardView,
  PreviewFoldersView,
  PreviewToolsView,
  PreviewWatchlistView,
} from './PreviewViews';

export type PreviewTab = 'dashboard' | 'board' | 'channels' | 'tools' | 'folders' | 'appearance' | 'privacy';

const PREVIEW_DARK_BASE: CSSProperties = {
  '--background': 'oklch(0.13 0 0)',
  '--foreground': 'oklch(0.94 0 0)',
  '--card': 'oklch(0.165 0 0)',
  '--card-foreground': 'oklch(0.94 0 0)',
  '--popover': 'oklch(0.175 0 0)',
  '--popover-foreground': 'oklch(0.94 0 0)',
  '--primary': 'oklch(0.935 0 0)',
  '--primary-foreground': 'oklch(0.145 0 0)',
  '--secondary': 'oklch(0.215 0 0)',
  '--secondary-foreground': 'oklch(0.935 0 0)',
  '--muted': 'oklch(0.205 0 0)',
  '--muted-foreground': 'oklch(0.64 0 0)',
  '--accent': 'oklch(0.24 0 0)',
  '--accent-foreground': 'oklch(0.955 0 0)',
  '--border': 'oklch(0.255 0 0)',
  '--input': 'oklch(0.255 0 0)',
  '--sidebar': 'oklch(0.142 0 0)',
  '--sidebar-foreground': 'oklch(0.90 0 0)',
  '--sidebar-border': 'oklch(0.235 0 0)',
  colorScheme: 'dark',
} as CSSProperties;

const PREVIEW_LIGHT_BASE: CSSProperties = {
  '--background': 'oklch(0.985 0 0)',
  '--foreground': 'oklch(0.145 0 0)',
  '--card': 'oklch(1 0 0)',
  '--card-foreground': 'oklch(0.145 0 0)',
  '--popover': 'oklch(1 0 0)',
  '--popover-foreground': 'oklch(0.145 0 0)',
  '--primary': 'oklch(0.205 0 0)',
  '--primary-foreground': 'oklch(0.985 0 0)',
  '--secondary': 'oklch(0.955 0 0)',
  '--secondary-foreground': 'oklch(0.205 0 0)',
  '--muted': 'oklch(0.955 0 0)',
  '--muted-foreground': 'oklch(0.46 0 0)',
  '--accent': 'oklch(0.945 0 0)',
  '--accent-foreground': 'oklch(0.205 0 0)',
  '--border': 'oklch(0.89 0 0)',
  '--input': 'oklch(0.89 0 0)',
  '--sidebar': 'oklch(0.968 0 0)',
  '--sidebar-foreground': 'oklch(0.205 0 0)',
  '--sidebar-border': 'oklch(0.89 0 0)',
  colorScheme: 'light',
} as CSSProperties;

const ACCENT_RADIUS: Record<PreviewAccent, string> = {
  sharp: '0rem',
  balanced: '0.5rem',
  round: '0.85rem',
};

const WORKSPACE_TABS: Array<{ id: PreviewTab; label: string; icon: typeof LayoutDashboard; badge?: string }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'board', label: 'Content Board', icon: KanbanSquare },
  { id: 'channels', label: 'Channels', icon: Tv, badge: '2' },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'folders', label: 'Folders', icon: FolderCog },
];

const TITLES: Record<PreviewTab, string> = {
  dashboard: 'Dashboard',
  board: 'Content Board',
  channels: 'Channels',
  tools: 'Tools',
  folders: 'Folders',
  appearance: 'Appearance',
  privacy: 'How It Works',
};

const CHANNELS = [
  { id: 'ishowspeed', name: 'IShowSpeed', count: 31 },
  { id: 'pewdiepie', name: 'PewDiePie', count: 18 },
] as const;

export function LiveAppPreview() {
  const [tab, setTab] = useState<PreviewTab>('dashboard');
  const [previewMode, setPreviewMode] = useState<'dark' | 'light'>('dark');
  const [previewRadius, setPreviewRadius] = useState<PreviewAccent>('balanced');
  const [collapsed, setCollapsed] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<'ishowspeed' | 'pewdiepie'>('ishowspeed');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [spin, setSpin] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const flashNote = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote((prev) => (prev === msg ? null : prev)), 2200);
  };

  const handleRefresh = () => {
    setSpin(true);
    flashNote('Sample workspace refreshed');
    window.setTimeout(() => setSpin(false), 500);
  };

  const scopedStyle: CSSProperties = {
    ...(previewMode === 'dark' ? PREVIEW_DARK_BASE : PREVIEW_LIGHT_BASE),
    '--radius': ACCENT_RADIUS[previewRadius],
  } as CSSProperties;

  const quickJumpList: Array<{ label: string; tab: PreviewTab }> = [
    { label: 'Dashboard', tab: 'dashboard' },
    { label: 'Content Board', tab: 'board' },
    { label: 'Channels & Watchlist', tab: 'channels' },
    { label: 'Tools (RPM & Watch Time)', tab: 'tools' },
    { label: 'Folders & Updates', tab: 'folders' },
    { label: 'Appearance (Theme)', tab: 'appearance' },
    { label: 'How It Works & Privacy', tab: 'privacy' },
  ];
  const quickJumpTargets = quickJumpList.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  return (
    <div
      data-preview-mode={previewMode}
      style={scopedStyle}
      className={`${previewMode === 'dark' ? 'dark' : ''} relative rounded-2xl border border-border bg-background text-foreground overflow-hidden shadow-2xl`}
    >
      {/* Traveling top accent hairline */}
      <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 right-0 h-px overflow-hidden z-30">
        <div className="w-40 h-full bg-foreground/60 cd-beam-scan" />
      </div>

      {/* Fixed desktop height prevents shrink/expand jumps when switching preview tabs */}
      <div
        className={`grid grid-cols-1 h-[620px] md:h-[580px] transition-[grid-template-columns] duration-150 ${
          collapsed ? 'md:grid-cols-[56px_1fr]' : 'md:grid-cols-[216px_1fr]'
        }`}
      >
        <aside className="border-b md:border-b-0 md:border-r border-sidebar-border bg-sidebar flex flex-col select-none min-h-0">
          <div className={`h-11 px-2.5 border-b border-sidebar-border flex items-center shrink-0 ${collapsed ? 'justify-center' : 'justify-between'}`}>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setTab('dashboard')}
                className="flex items-center gap-2 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-sm bg-primary text-primary-foreground text-[0.5625rem] font-bold flex items-center justify-center shrink-0">
                  CD
                </span>
                <span className="text-xs font-semibold tracking-tight text-foreground">ChannelDesk</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand preview sidebar' : 'Collapse preview sidebar'}
              className="hidden md:flex w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent items-center justify-center cursor-pointer"
            >
              {collapsed ? <PanelLeftOpen className="w-3.5 h-3.5 shrink-0" /> : <PanelLeftClose className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>

          <div className="p-2 flex md:flex-col gap-0.5 overflow-x-auto no-scrollbar shrink-0">
            {!collapsed && (
              <div className="hidden md:block px-2 pt-1 pb-1 text-[0.59375rem] font-medium uppercase tracking-wider text-muted-foreground">
                Workspace
              </div>
            )}
            {WORKSPACE_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`h-8 rounded-md text-xs flex items-center whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                    collapsed ? 'w-9 justify-center mx-auto px-0' : 'px-2.5 justify-between gap-2'
                  } ${
                    active
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {!collapsed && <span>{t.label}</span>}
                  </span>
                  {!collapsed && t.badge && (
                    <span className="hidden md:inline text-[0.59375rem] px-1.5 py-px rounded-sm bg-secondary text-muted-foreground tabular-nums font-mono">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {!collapsed && (
            <div className="hidden md:block flex-1 min-h-0 overflow-y-auto px-2 py-2 border-t border-sidebar-border space-y-1">
              <div className="px-2 pb-1 text-[0.59375rem] font-medium uppercase tracking-wider text-muted-foreground">
                My Channels
              </div>
              {CHANNELS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setSelectedChannelId(ch.id);
                    setTab('channels');
                  }}
                  className="w-full h-7 px-2 rounded-md flex items-center justify-between text-[0.6875rem] text-muted-foreground hover:bg-accent/60 hover:text-foreground cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="truncate">{ch.name}</span>
                  </span>
                  <span className="text-[0.625rem] font-mono tabular-nums">{ch.count}</span>
                </button>
              ))}
            </div>
          )}

          <div className="hidden md:flex flex-col gap-0.5 p-2 border-t border-sidebar-border text-xs shrink-0 mt-auto">
            <button
              type="button"
              onClick={() => setTab('appearance')}
              className={`h-7 rounded-md flex items-center cursor-pointer transition-colors ${
                collapsed ? 'justify-center px-0' : 'px-2 gap-2'
              } ${tab === 'appearance' ? 'bg-accent text-foreground font-medium' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'}`}
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Appearance</span>}
            </button>
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`h-7 rounded-md flex items-center cursor-pointer transition-colors ${
                collapsed ? 'justify-center px-0' : 'px-2 gap-2'
              } ${tab === 'privacy' ? 'bg-accent text-foreground font-medium' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>How It Works</span>}
            </button>
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setTab('folders')}
              className="hidden md:block p-2 border-t border-sidebar-border space-y-1 text-left cursor-pointer hover:bg-accent/40 transition-colors shrink-0"
            >
              <div className="px-2 py-1.5 rounded-md bg-secondary/60 border border-border flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-mono text-[0.59375rem] text-foreground truncate">G:\My Drive\ChannelDesk</span>
              </div>
              <div className="px-1 flex items-center justify-between text-[0.5625rem] text-muted-foreground font-mono">
                <span>v{getAppVersion()}</span>
                <span>Sample</span>
              </div>
            </button>
          )}
        </aside>

        {/* Right Pane: Uniform h-7 Toolbar + Independently Scrollable Fixed-Height Content */}
        <div className="relative flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="h-11 shrink-0 px-3 sm:px-4 border-b border-border bg-background flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[0.71875rem] min-w-0">
              <button
                type="button"
                onClick={() => setTab('dashboard')}
                className="text-muted-foreground hover:text-foreground hidden sm:inline cursor-pointer"
              >
                ChannelDesk
              </button>
              <span className="text-muted-foreground/50 hidden sm:inline">/</span>
              <span className="font-medium text-foreground truncate">{TITLES[tab]}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="hidden lg:inline-flex h-7 px-2 rounded-md border border-border bg-card hover:bg-accent text-[0.625rem] text-muted-foreground hover:text-foreground items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-3 h-3 shrink-0" /> Jump...
                <kbd className="font-mono text-[0.5625rem] px-1 rounded-sm bg-secondary border border-border">/</kbd>
              </button>
              <span className="hidden sm:inline-flex h-7 px-2 rounded-md bg-secondary border border-border text-[0.59375rem] font-medium text-foreground items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                Demo
              </span>
              <button
                type="button"
                onClick={() => setPreviewMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                aria-label="Toggle preview theme only"
                className="w-7 h-7 shrink-0 rounded-md border border-border bg-card hover:bg-accent text-foreground flex items-center justify-center cursor-pointer"
              >
                {previewMode === 'dark' ? <Sun className="w-3.5 h-3.5 shrink-0" /> : <Moon className="w-3.5 h-3.5 shrink-0" />}
              </button>
              <button
                type="button"
                onClick={handleRefresh}
                aria-label="Refresh sample workspace"
                className="hidden sm:flex w-7 h-7 shrink-0 rounded-md border border-border bg-card hover:bg-accent text-muted-foreground hover:text-foreground items-center justify-center cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 shrink-0 ${spin ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setTab('folders')}
                className="hidden sm:inline-flex h-7 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-[0.625rem] font-medium text-foreground items-center gap-1 cursor-pointer"
              >
                <FolderOpen className="w-3 h-3 shrink-0 text-muted-foreground" /> Switch
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="border-b border-border bg-card px-3 py-2 space-y-1.5 text-xs shrink-0">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to a preview page..."
                className="w-full h-7 px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:border-ring"
              />
              <div className="flex flex-wrap gap-1">
                {quickJumpTargets.map((item) => (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => {
                      setTab(item.tab);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="h-6 px-2 rounded-sm border border-border bg-background hover:bg-accent text-[0.65625rem] text-foreground cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-background min-w-0">
            <div key={tab} className="cd-page-in">
              {tab === 'dashboard' && (
                <PreviewDashboardView
                  onOpenBoard={() => setTab('board')}
                  onOpenFolders={() => setTab('folders')}
                />
              )}
              {tab === 'board' && <PreviewBoardView />}
              {tab === 'channels' && (
                <PreviewWatchlistView
                  selectedId={selectedChannelId}
                  onSelectId={setSelectedChannelId}
                />
              )}
              {tab === 'tools' && <PreviewToolsView />}
              {tab === 'folders' && <PreviewFoldersView />}
              {tab === 'appearance' && (
                <PreviewAppearanceView
                  mode={previewMode}
                  onModeChange={setPreviewMode}
                  radius={previewRadius}
                  onRadiusChange={setPreviewRadius}
                />
              )}
              {tab === 'privacy' && <PreviewPrivacyView />}
            </div>
          </div>

          {note && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-[0.6875rem] font-medium shadow-lg pointer-events-none">
              {note}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
