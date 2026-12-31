import { useEffect, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Link } from '@tanstack/react-router';
import {
  Archive,
  ArchiveRestore,
  FolderOpen,
  Maximize2,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { DesktopBadge, useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { Dialog } from '@/components/ui/Dialog';
import { Tooltip } from '@/components/ui/Tooltip';
import { KindBadge } from '@/features/dashboard/ItemCard';
import { AudioCaptionsTab } from '@/features/items/AudioCaptionsTab';
import { MediaTab } from '@/features/items/MediaTab';
import { MetadataTab } from '@/features/items/MetadataTab';
import { ReviewNotesTab } from '@/features/items/ReviewNotesTab';
import { ScriptTab } from '@/features/items/ScriptTab';
import { UploadPackTab } from '@/features/items/UploadPackTab';
import { isTauriRuntime, tauriStorageAdapter } from '@/lib/storageAdapter';
import type { DiscoveredItem } from '@/lib/schemas';

const STORAGE_WIDTH = 'channeldesk.drawer.width';
const DEFAULT_WIDTH = 720;
const MIN_WIDTH = 460;
const MAX_WIDTH = 1080;

const TABS = [
  { id: 'metadata', label: 'Details & Copy' },
  { id: 'script', label: 'Script' },
  { id: 'media', label: 'Media & Covers' },
  { id: 'audio', label: 'Audio & Captions' },
  { id: 'review', label: 'Review Notes' },
  { id: 'pack', label: 'Checklist & Export' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function readWidth(): number {
  try {
    const n = Number(window.localStorage.getItem(STORAGE_WIDTH));
    if (Number.isFinite(n) && n >= MIN_WIDTH && n <= MAX_WIDTH) return n;
  } catch { /* noop */ }
  return DEFAULT_WIDTH;
}

/**
 * Right-to-left resizable Item Edit Drawer.
 * Keeps the user on the Content Board while editing titles/descriptions/tags
 * with 1-click Copy buttons, file attachment, Archive, and safe Recycle Delete.
 */
export function ItemEditDrawer({
  item,
  onClose,
}: {
  item: DiscoveredItem | null;
  onClose: () => void;
}) {
  const { scan, rescan, updateItem, notify } = useWorkspace();
  const { openDesktopOnly } = useDesktopOnly();
  const isDesktop = isTauriRuntime();
  const [tab, setTab] = useState<TabId>('metadata');
  const [width, setWidth] = useState<number>(readWidth);
  const [resizing, setResizing] = useState(false);
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [showRename, setShowRename] = useState(false);
  const [renameTitle, setRenameTitle] = useState('');
  const [busyFile, setBusyFile] = useState(false);
  const startXRef = useRef(0);
  const startWRef = useRef(width);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmTrash) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose, confirmTrash]);

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    startXRef.current = e.clientX;
    startWRef.current = width;
    setResizing(true);

    const onMove = (ev: PointerEvent) => {
      const delta = startXRef.current - ev.clientX;
      const next = Math.max(MIN_WIDTH, Math.min(Math.min(MAX_WIDTH, window.innerWidth - 64), startWRef.current + delta));
      setWidth(next);
    };

    const onUp = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  useEffect(() => {
    if (resizing) return;
    try { window.localStorage.setItem(STORAGE_WIDTH, String(Math.round(width))); } catch { /* noop */ }
  }, [resizing, width]);

  if (!item || !scan) return null;

  const channel = scan.channels.find((c) => c.slug === item.channelSlug);

  const handleAttachFile = async () => {
    if (!isTauriRuntime()) {
      notify('Adding local files requires the Desktop App.');
      return;
    }
    setBusyFile(true);
    try {
      const picked = await openDialog({
        multiple: false,
        title: 'Add Video, Cover Image, Audio, or Captions',
      });
      if (!picked || typeof picked !== 'string') return;
      const savedName = await invoke<string>('import_local_asset', {
        rootPath: scan.rootPath,
        channelSlug: item.channelSlug,
        kind: item.kind,
        itemSlug: item.slug,
        sourcePath: picked,
        targetName: null,
      });
      await rescan(true);
      notify(`Added "${savedName}" to this item`);
    } catch (e) {
      notify(typeof e === 'string' ? e : e instanceof Error ? e.message : 'Could not add file');
    } finally {
      setBusyFile(false);
    }
  };

  const handleToggleArchive = async () => {
    try {
      const next = !item.meta.archived;
      await updateItem({ ...item.meta, archived: next });
      notify(next ? 'Moved to Archive' : 'Restored from Archive');
    } catch { /* surfaced by context */ }
  };

  const handleConfirmTrash = async () => {
    if (!isTauriRuntime()) {
      notify('Deleting folders requires the Desktop App.');
      return;
    }
    try {
      await invoke('trash_item', {
        rootPath: scan.rootPath,
        channelSlug: item.channelSlug,
        kind: item.kind,
        itemSlug: item.slug,
      });
      setConfirmTrash(false);
      onClose();
      await rescan(true);
      notify('Moved to Recycle folder (.trash)');
    } catch (e) {
      notify(typeof e === 'string' ? e : e instanceof Error ? e.message : 'Could not delete item');
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTitle.trim()) return;
    if (!isTauriRuntime()) {
      notify('Renaming folders requires the Desktop App.');
      return;
    }
    try {
      await invoke('rename_item_folder', {
        rootPath: scan.rootPath,
        channelSlug: item.channelSlug,
        kind: item.kind,
        oldSlug: item.slug,
        newTitle: renameTitle.trim(),
      });
      setShowRename(false);
      onClose();
      await rescan(true);
      notify(`Renamed to "${renameTitle.trim()}"`);
    } catch (err) {
      notify(typeof err === 'string' ? err : err instanceof Error ? err.message : 'Could not rename item');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-label={`Edit ${item.meta.title || item.slug}`}
        style={{ width: typeof window !== 'undefined' && window.innerWidth < 640 ? window.innerWidth : Math.min(width, typeof window !== 'undefined' ? window.innerWidth - 36 : width) }}
        className="relative h-full bg-card border-l border-border shadow-2xl flex flex-col max-w-full"
      >
        {/* Left Drag-to-Resize Handle */}
        <Tooltip content="Drag to resize · Double-click to reset" side="left">
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize edit panel"
            onPointerDown={startResize}
            onDoubleClick={() => setWidth(DEFAULT_WIDTH)}
            className="absolute top-0 -left-[4px] w-[8px] h-full cursor-col-resize z-30 group"
          >
            <div className={`mx-auto w-[2px] h-full transition-colors ${resizing ? 'bg-foreground/60' : 'bg-transparent group-hover:bg-foreground/30'}`} />
          </div>
        </Tooltip>

        {/* Sticky Header */}
        <header className="shrink-0 px-5 pt-4 pb-0 border-b border-border bg-card space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <KindBadge kind={item.kind} />
                <span className="text-[0.6875rem] text-muted-foreground truncate">{channel?.name ?? item.channelSlug}</span>
                {item.meta.archived && (
                  <span className="px-1.5 py-px rounded-sm bg-amber-500/15 border border-amber-500/30 text-[0.625rem] text-amber-700 dark:text-amber-300">
                    Archived
                  </span>
                )}
              </div>
              <h2 className="text-base font-semibold text-foreground truncate">
                {item.meta.title || item.slug}
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
              <Tooltip content={isDesktop ? 'Add file (video, cover, audio, captions)' : 'Desktop App required to attach local files'} side="bottom">
                <button
                  type="button"
                  disabled={busyFile}
                  onClick={() => {
                    if (!isDesktop) {
                      openDesktopOnly(
                        'Attach Local Files',
                        'Copying videos, cover images, audio, and caption files into your item folder requires the Windows Desktop App.',
                      );
                      return;
                    }
                    void handleAttachFile();
                  }}
                  aria-label="Add file to item"
                  className={`h-7 px-2 rounded-md border border-border bg-secondary hover:bg-accent text-[0.6875rem] text-foreground inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 ${!isDesktop ? 'opacity-55' : ''}`}
                >
                  <Upload className="w-3 h-3 text-sky-500" /> Add File
                  {!isDesktop && <DesktopBadge />}
                </button>
              </Tooltip>

              <Tooltip content={isDesktop ? 'Open folder on PC' : 'Desktop App required to open folders on your PC'} side="bottom">
                <button
                  type="button"
                  aria-label="Open folder"
                  onClick={() => {
                    if (!isDesktop) {
                      openDesktopOnly(
                        'Open Folder on PC',
                        'Web browsers cannot launch Windows File Explorer for a folder path. Use the Windows Desktop App to jump straight to any item folder.',
                      );
                      return;
                    }
                    void tauriStorageAdapter.revealFolder(item.folderPath).catch(() => notify('Could not open folder'));
                  }}
                  className={`w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer ${!isDesktop ? 'opacity-50' : ''}`}
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
                </button>
              </Tooltip>

              <Tooltip content={item.meta.archived ? 'Restore from archive' : 'Archive item'} side="bottom">
                <button
                  type="button"
                  aria-label={item.meta.archived ? 'Restore item' : 'Archive item'}
                  onClick={() => void handleToggleArchive()}
                  className="w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer"
                >
                  {item.meta.archived ? <ArchiveRestore className="w-3.5 h-3.5 text-emerald-500" /> : <Archive className="w-3.5 h-3.5 text-violet-500" />}
                </button>
              </Tooltip>

              <Tooltip content={isDesktop ? 'Rename item & folder' : 'Desktop App required to rename disk folders'} side="bottom">
                <button
                  type="button"
                  aria-label="Rename item"
                  onClick={() => {
                    if (!isDesktop) {
                      openDesktopOnly(
                        'Rename Item & Folder',
                        'Renaming a video folder cleanly on disk requires the Windows Desktop App.',
                      );
                      return;
                    }
                    setRenameTitle(item.meta.title || item.slug);
                    setShowRename(true);
                  }}
                  className={`w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer ${!isDesktop ? 'opacity-50' : ''}`}
                >
                  <Pencil className="w-3.5 h-3.5 text-sky-500" />
                </button>
              </Tooltip>

              <Tooltip content={isDesktop ? 'Move to Recycle folder' : 'Desktop App required to move folders to Recycle bin'} side="bottom">
                <button
                  type="button"
                  aria-label="Delete item"
                  onClick={() => {
                    if (!isDesktop) {
                      openDesktopOnly(
                        'Move Item to Recycle Bin',
                        'Safely moving folders into .trash requires the Windows Desktop App.',
                      );
                      return;
                    }
                    setConfirmTrash(true);
                  }}
                  className={`w-7 h-7 shrink-0 rounded-md text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer ${!isDesktop ? 'opacity-50' : ''}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </Tooltip>

              <Tooltip content="Open full page" side="bottom">
                <Link
                  to="/items/$channelSlug/$kind/$itemSlug"
                  params={{ channelSlug: item.channelSlug, kind: item.kind, itemSlug: item.slug }}
                  aria-label="Open full page"
                  className="w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-cyan-500" />
                </Link>
              </Tooltip>

              <Tooltip content="Close panel" shortcut="Esc" side="bottom">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close edit panel"
                  className="w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </Tooltip>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1 -mb-px">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-2 text-[0.71875rem] border-b-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'border-foreground text-foreground font-medium'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.label}
                {t.id === 'review' && item.unresolvedNotes > 0 && (
                  <span className="ml-1.5 px-1.5 py-px rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[0.59375rem]">
                    {item.unresolvedNotes}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          {tab === 'metadata' && <MetadataTab item={item} channel={channel} onSave={updateItem} />}
          {tab === 'script' && <ScriptTab rootPath={scan.rootPath} item={item} onChanged={rescan} notify={notify} />}
          {tab === 'media' && <MediaTab rootPath={scan.rootPath} item={item} channel={channel} />}
          {tab === 'audio' && <AudioCaptionsTab rootPath={scan.rootPath} item={item} onChanged={rescan} notify={notify} />}
          {tab === 'review' && <ReviewNotesTab rootPath={scan.rootPath} item={item} onChanged={rescan} notify={notify} />}
          {tab === 'pack' && <UploadPackTab rootPath={scan.rootPath} item={item} channel={channel} onChanged={rescan} notify={notify} />}
        </div>
      </aside>

      <Dialog
        open={confirmTrash}
        onOpenChange={setConfirmTrash}
        title="Move to Recycle Folder?"
        description={`"${item.meta.title || item.slug}" will be moved safely into your folder's Recycle bin (.trash). Nothing is permanently erased, so you can restore it anytime.`}
      >
        <div className="flex justify-end gap-2 pt-2 text-xs">
          <button
            type="button"
            onClick={() => setConfirmTrash(false)}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmTrash()}
            className="h-8 px-3.5 rounded-md bg-destructive hover:opacity-90 text-destructive-foreground font-medium cursor-pointer"
          >
            Move to Recycle
          </button>
        </div>
      </Dialog>

      <Dialog
        open={showRename}
        onOpenChange={setShowRename}
        title="Rename Item & Folder"
        description="Updates both the display title and its folder name cleanly on disk."
      >
        <form onSubmit={(e) => void handleRename(e)} className="space-y-4 text-xs">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">New Title</span>
            <input
              autoFocus
              value={renameTitle}
              onChange={(e) => setRenameTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRename(false)}
              className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!renameTitle.trim()}
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 cursor-pointer disabled:opacity-40"
            >
              Rename
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
