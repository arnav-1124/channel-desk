import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from '@tanstack/react-router';
import {
  Film,
  FolderCog,
  FolderOpen,
  LayoutDashboard,
  MessageSquare,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Tv,
  Wrench,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

/** Vercel/Supabase-grade Ctrl+K / Cmd+K global Command Palette powered by `cmdk` */
export function CommandPalette({
  open,
  onOpenChange,
  onToggleSidebar,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleSidebar: () => void;
}) {
  const navigate = useNavigate();
  const { scan, connectFolder, rescan } = useWorkspace();
  const [search, setSearch] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  if (!open) return null;

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[1px] flex items-start justify-center pt-[14vh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Menu" className="text-xs">
          <div className="px-3.5 h-11 border-b border-border flex items-center gap-2.5">
            <Search className="w-4 h-4 text-sky-500 shrink-0" />
            <Command.Input
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder="Jump to channel, video, short, or run command..."
              className="flex-1 bg-transparent text-[0.8125rem] text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <kbd className="px-1.5 py-0.5 rounded-sm bg-secondary border border-border text-[0.59375rem] font-mono text-muted-foreground">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
              No matching channels, items, or commands.
            </Command.Empty>

            <Command.Group heading="Navigation" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[0.625rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
              <PaletteItem icon={LayoutDashboard} iconColor="text-sky-500" label="Dashboard (Stats & Graphs)" onSelect={() => run(() => void navigate({ to: '/' }))} />
              <PaletteItem icon={Film} iconColor="text-violet-500" label="Content Board (Kanban, List, Calendar)" onSelect={() => run(() => void navigate({ to: '/content' }))} />
              <PaletteItem icon={Tv} iconColor="text-rose-500" label="Channels & Watchlist" onSelect={() => run(() => void navigate({ to: '/channels' }))} />
              <PaletteItem icon={Wrench} iconColor="text-amber-500" label="Creator Tools (Offline)" keywords={['calculator', 'rpm', 'seo', 'csv', 'rss', 'embed', 'resize', 'banner', 'safe zone']} onSelect={() => run(() => void navigate({ to: '/tools' }))} />
              <PaletteItem icon={FolderCog} iconColor="text-emerald-500" label="Folders & Storage" onSelect={() => run(() => void navigate({ to: '/settings' }))} />
              <PaletteItem icon={Palette} iconColor="text-fuchsia-500" label="Appearance & Theme Studio" keywords={['theme', 'tweakcn', 'colors', 'dark', 'light', 'font']} onSelect={() => run(() => void navigate({ to: '/theme' }))} />
              <PaletteItem icon={ShieldCheck} iconColor="text-cyan-500" label="How It Works & Privacy" keywords={['network', 'api', 'privacy', 'offline', 'web', 'desktop']} onSelect={() => run(() => void navigate({ to: '/transparency' }))} />
            </Command.Group>

            <Command.Group heading="Actions" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[0.625rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
              <PaletteItem icon={FolderOpen} iconColor="text-amber-500" label="Connect / Switch Root Folder" onSelect={() => run(() => void connectFolder())} />
              {scan && <PaletteItem icon={RefreshCw} iconColor="text-cyan-500" label="Rescan Folder Now" onSelect={() => run(() => void rescan())} />}
              <PaletteItem icon={LayoutDashboard} iconColor="text-sky-500" label="Toggle Sidebar" shortcut="Ctrl+B" onSelect={() => run(onToggleSidebar)} />
            </Command.Group>

            {scan && scan.channels.length > 0 && (
              <Command.Group heading="Channels" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[0.625rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
                {scan.channels.map((ch) => (
                  <PaletteItem
                    key={ch.slug}
                    icon={Tv}
                    label={ch.name}
                    hint={ch.handle ?? ch.slug}
                    onSelect={() => run(() => void navigate({ to: '/channels' }))}
                  />
                ))}
              </Command.Group>
            )}

            {scan && scan.items.length > 0 && (
              <Command.Group heading="Videos, Shorts & Posts" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[0.625rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground">
                {scan.items.map((it) => {
                  const Icon = it.kind === 'video' ? Film : it.kind === 'short' ? Smartphone : MessageSquare;
                  return (
                    <PaletteItem
                      key={`${it.channelSlug}-${it.kind}-${it.slug}`}
                      icon={Icon}
                      label={it.meta.title || it.slug}
                      hint={`${it.channelSlug} · ${it.kind}`}
                      keywords={[it.slug, it.channelSlug, it.kind, ...it.meta.tags, ...it.meta.hashtags]}
                      onSelect={() =>
                        run(() =>
                          void navigate({
                            to: '/items/$channelSlug/$kind/$itemSlug',
                            params: { channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug },
                          })
                        )
                      }
                    />
                  );
                })}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

function PaletteItem({
  icon: Icon,
  iconColor = 'text-muted-foreground',
  label,
  hint,
  shortcut,
  keywords,
  onSelect,
}: {
  icon: typeof Tv;
  iconColor?: string;
  label: string;
  hint?: string;
  shortcut?: string;
  keywords?: string[];
  onSelect: () => void;
}) {
  return (
    <Command.Item
      keywords={keywords}
      onSelect={onSelect}
      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-xs text-muted-foreground cursor-pointer data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <Icon className={`w-3.5 h-3.5 shrink-0 ${iconColor}`} />
        <span className="truncate">{label}</span>
      </span>
      <span className="flex items-center gap-2 shrink-0">
        {hint && <span className="text-[0.625rem] text-muted-foreground truncate max-w-[140px]">{hint}</span>}
        {shortcut && (
          <kbd className="px-1 py-px rounded-sm bg-secondary border border-border text-[0.59375rem] font-mono text-muted-foreground">
            {shortcut}
          </kbd>
        )}
      </span>
    </Command.Item>
  );
}
