import { useEffect, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Link } from '@tanstack/react-router';
import {
  Archive,
  ArchiveRestore,
  FolderOpen,
  Maximize2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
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
  const [tab, setTab] = useState<TabId>('metadata');
  const [width, setWidth] = useState<number>(readWidth);
  const [resizing, setResizing] = useState(false);
  const [confirmTrash, setConfirmTrash] = useState(false);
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

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-label={`Edit ${item.meta.title || item.slug}`}
        style={{ width: Math.min(width, typeof window !== 'undefined' ? window.innerWidth - 36 : width) }}
        className="relative h-full bg-[#0d0d10] border-l border-white/[0.12] shadow-[-24px_0_60px_rgba(0,0,0,0.8)] flex flex-col max-w-full"
      >
        {/* Left Drag-to-Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize edit panel"
          onPointerDown={startResize}
          onDoubleClick={() => setWidth(DEFAULT_WIDTH)}
          className="absolute top-0 -left-[4px] w-[8px] h-full cursor-col-resize z-30 group"
        >
          <div className={`mx-auto w-[2px] h-full transition-colors ${resizing ? 'bg-sky-400/80' : 'bg-transparent group-hover:bg-white/30'}`} />
        </div>

        {/* Sticky Header */}
        <header className="shrink-0 px-5 pt-4 pb-0 border-b border-white/[0.08] bg-[#0d0d10] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <KindBadge kind={item.kind} />
                <span className="text-[11px] text-ink-muted truncate">{channel?.name ?? item.channelSlug}</span>
                {item.meta.archived && (
                  <span className="px-1.5 py-px rounded bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200">
                    Archived
                  </span>
                )}
              </div>
              <h2 className="text-base font-semibold text-white truncate">
                {item.meta.title || item.slug}
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Tooltip content="Add file (video, cover, audio, captions)" side="bottom">
                <button
                  type="button"
                  disabled={busyFile}
                  onClick={() => void handleAttachFile()}
                  aria-label="Add file to item"
                  className="h-7 px-2 rounded-md border border-white/[0.1] bg-elevated hover:bg-white/[0.08] text-[11px] text-ink-primary inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Upload className="w-3 h-3" /> Add File
                </button>
              </Tooltip>

              <Tooltip content="Open folder on PC" side="bottom">
                <button
                  type="button"
                  aria-label="Open folder"
                  onClick={() => void tauriStorageAdapter.revealFolder(item.folderPath).catch(() => notify('Could not open folder'))}
                  className="w-7 h-7 rounded-md text-ink-secondary hover:text-white hover:bg-white/[0.07] flex items-center justify-center cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                </button>
              </Tooltip>

              <Tooltip content={item.meta.archived ? 'Restore from archive' : 'Archive item'} side="bottom">
                <button
                  type="button"
                  aria-label={item.meta.archived ? 'Restore item' : 'Archive item'}
                  onClick={() => void handleToggleArchive()}
                  className="w-7 h-7 rounded-md text-ink-secondary hover:text-white hover:bg-white/[0.07] flex items-center justify-center cursor-pointer"
                >
                  {item.meta.archived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                </button>
              </Tooltip>

              <Tooltip content="Move to Recycle folder" side="bottom">
                <button
                  type="button"
                  aria-label="Delete item"
                  onClick={() => setConfirmTrash(true)}
                  className="w-7 h-7 rounded-md text-ink-secondary hover:text-red-300 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </Tooltip>

              <Tooltip content="Open full page" side="bottom">
                <Link
                  to="/items/$channelSlug/$kind/$itemSlug"
                  params={{ channelSlug: item.channelSlug, kind: item.kind, itemSlug: item.slug }}
                  aria-label="Open full page"
                  className="w-7 h-7 rounded-md text-ink-secondary hover:text-white hover:bg-white/[0.07] flex items-center justify-center"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </Link>
              </Tooltip>

              <Tooltip content="Close panel" shortcut="Esc" side="bottom">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close edit panel"
                  className="w-7 h-7 rounded-md text-ink-secondary hover:text-white hover:bg-white/[0.1] flex items-center justify-center cursor-pointer ml-1"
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
                className={`px-2.5 py-2 text-[11.5px] border-b-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'border-white text-white font-medium'
                    : 'border-transparent text-ink-muted hover:text-ink-primary'
                }`}
              >
                {t.label}
                {t.id === 'review' && item.unresolvedNotes > 0 && (
                  <span className="ml-1.5 px-1.5 py-px rounded-full bg-amber-500/20 text-amber-200 text-[9.5px]">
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
            className="h-8 px-3 rounded-md border border-white/[0.12] bg-elevated hover:bg-white/[0.08] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmTrash()}
            className="h-8 px-3.5 rounded-md bg-red-500/90 hover:bg-red-500 text-white font-medium cursor-pointer"
          >
            Move to Recycle
          </button>
        </div>
      </Dialog>
    </div>
  );
}
