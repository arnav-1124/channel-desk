import { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from '@tanstack/react-router';
import {
  Film,
  FolderCog,
  FolderOpen,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  Search,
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
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-start justify-center pt-[14vh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-white/[0.14] bg-[#121215] shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Menu" className="text-xs">
          <div className="px-3.5 h-11 border-b border-white/[0.08] flex items-center gap-2.5">
            <Search className="w-4 h-4 text-ink-muted shrink-0" />
            <Command.Input
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder="Jump to channel, video, short, or run command..."
              className="flex-1 bg-transparent text-[13px] text-white placeholder:text-ink-muted focus:outline-none"
            />
            <kbd className="px-1.5 py-0.5 rounded bg-white/[0.07] border border-white/[0.1] text-[9.5px] font-mono text-ink-muted">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center text-xs text-ink-muted">
              No matching channels, items, or commands.
            </Command.Empty>

            <Command.Group heading="Navigation" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-muted">
              <PaletteItem icon={LayoutDashboard} label="Dashboard (Stats & Graphs)" onSelect={() => run(() => void navigate({ to: '/' }))} />
              <PaletteItem icon={Film} label="Content Board (Kanban, List, Calendar)" onSelect={() => run(() => void navigate({ to: '/content' }))} />
              <PaletteItem icon={Tv} label="Channels & Watchlist" onSelect={() => run(() => void navigate({ to: '/channels' }))} />
              <PaletteItem icon={Wrench} label="Creator Tools (Offline)" keywords={['calculator', 'rpm', 'seo', 'csv', 'rss', 'embed', 'resize', 'banner', 'safe zone']} onSelect={() => run(() => void navigate({ to: '/tools' }))} />
              <PaletteItem icon={FolderCog} label="Folders & Data Contract" onSelect={() => run(() => void navigate({ to: '/settings' }))} />
            </Command.Group>

            <Command.Group heading="Actions" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-muted">
              <PaletteItem icon={FolderOpen} label="Connect / Switch Root Folder" onSelect={() => run(() => void connectFolder())} />
              {scan && <PaletteItem icon={RefreshCw} label="Rescan Folder Now" onSelect={() => run(() => void rescan())} />}
              <PaletteItem icon={LayoutDashboard} label="Toggle Sidebar" shortcut="Ctrl+B" onSelect={() => run(onToggleSidebar)} />
            </Command.Group>

            {scan && scan.channels.length > 0 && (
              <Command.Group heading="Channels" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-muted">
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
              <Command.Group heading="Videos, Shorts & Posts" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-muted">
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
  label,
  hint,
  shortcut,
  keywords,
  onSelect,
}: {
  icon: typeof Tv;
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
      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-xs text-ink-secondary cursor-pointer data-[selected=true]:bg-white/[0.08] data-[selected=true]:text-white"
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <Icon className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
        <span className="truncate">{label}</span>
      </span>
      <span className="flex items-center gap-2 shrink-0">
        {hint && <span className="text-[10px] text-ink-muted truncate max-w-[140px]">{hint}</span>}
        {shortcut && (
          <kbd className="px-1 py-px rounded bg-white/[0.07] border border-white/[0.1] text-[9.5px] font-mono text-ink-muted">
            {shortcut}
          </kbd>
        )}
      </span>
    </Command.Item>
  );
}
