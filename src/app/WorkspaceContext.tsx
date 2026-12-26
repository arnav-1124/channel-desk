import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { listen } from '@tauri-apps/api/event';
import { activeStorageAdapter, isTauriRuntime, supportsWebDirectoryPicker } from '@/lib/storageAdapter';
import type { ChannelMeta, ContentItemMeta, ContentKind, ContentStatus, DiscoveredItem, WorkspaceScan } from '@/lib/schemas';

interface WorkspaceContextValue {
  scan: WorkspaceScan | null;
  recentRoots: string[];
  busy: boolean;
  watchingLive: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  inTauri: boolean;
  webFsSupported: boolean;
  clearError: () => void;
  connectFolder: (explicitPath?: string) => Promise<void>;
  rescan: (silent?: boolean) => Promise<void>;
  createSample: () => Promise<void>;
  createChannel: (input: { name: string; slug?: string; handle?: string; language: string }) => Promise<ChannelMeta>;
  updateChannel: (meta: ChannelMeta) => Promise<ChannelMeta>;
  createItem: (input: { channelSlug: string; kind: ContentKind; title: string; slug?: string }) => Promise<ContentItemMeta>;
  updateItem: (meta: ContentItemMeta) => Promise<ContentItemMeta>;
  applyMetaUpdates: (updates: ContentItemMeta[], toastMessage?: string) => Promise<void>;
  bulkSetStatus: (items: DiscoveredItem[], status: ContentStatus) => Promise<void>;
  toast: string | null;
  notify: (msg: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function formatErr(e: unknown, fallback: string): string {
  if (typeof e === 'string' && e.trim()) return e;
  if (e instanceof Error && e.message.trim()) return e.message;
  return fallback;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [scan, setScan] = useState<WorkspaceScan | null>(null);
  const [recentRoots, setRecentRoots] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [watchingLive, setWatchingLive] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const rootRef = useRef<string | null>(null);
  const inTauri = isTauriRuntime();
  const webFsSupported = supportsWebDirectoryPicker();

  useEffect(() => {
    rootRef.current = scan?.rootPath ?? null;
  }, [scan?.rootPath]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  }, []);

  const connectFolder = useCallback(async (explicitPath?: string) => {
    setError(null);
    setBusy(true);
    try {
      const folder = explicitPath ?? (await activeStorageAdapter.pickRootFolder());
      if (!folder) return;
      const cfg = await activeStorageAdapter.setLastRoot(folder);
      setRecentRoots(cfg.recentRoots);
      const result = await activeStorageAdapter.scanWorkspace(folder);
      setScan(result);
      setLastSyncedAt(new Date().toISOString());
      notify(`Connected ${result.channels.length} channel(s), ${result.items.length} item(s)`);
    } catch (e) {
      setError(formatErr(e, 'Failed to connect folder'));
    } finally {
      setBusy(false);
    }
  }, [notify]);

  const rescan = useCallback(async (silent = false) => {
    const activeRoot = rootRef.current;
    if (!activeRoot) return;
    if (!silent) {
      setError(null);
      setBusy(true);
    }
    try {
      const result = await activeStorageAdapter.scanWorkspace(activeRoot);
      setScan(result);
      setLastSyncedAt(new Date().toISOString());
    } catch (e) {
      setError(formatErr(e, 'Rescan failed'));
    } finally {
      if (!silent) setBusy(false);
    }
  }, []);

  // Auto-load last opened folder on startup
  useEffect(() => {
    if (!inTauri) return;
    let active = true;
    (async () => {
      try {
        const cfg = await activeStorageAdapter.getAppConfig();
        if (!active) return;
        setRecentRoots(cfg.recentRoots);
        if (cfg.lastRootPath) {
          const result = await activeStorageAdapter.scanWorkspace(cfg.lastRootPath);
          if (active) {
            setScan(result);
            setLastSyncedAt(new Date().toISOString());
          }
        }
      } catch (e) {
        if (active) setError(formatErr(e, 'Failed restoring last folder'));
      }
    })();
    return () => { active = false; };
  }, [inTauri]);

  // Real-time 2-way folder sync via Rust `notify` -> Tauri `workspace-changed` event!
  useEffect(() => {
    if (!inTauri) return;
    let unlisten: (() => void) | null = null;
    let timer: number | null = null;
    listen<{ rootPath: string; reason: string; atMs: number }>('workspace-changed', () => {
      if (!rootRef.current) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void rescan(true);
      }, 220);
    })
      .then((fn) => {
        unlisten = fn;
        setWatchingLive(true);
      })
      .catch(() => {
        setWatchingLive(false);
      });
    return () => {
      if (timer) window.clearTimeout(timer);
      if (unlisten) unlisten();
      setWatchingLive(false);
    };
  }, [inTauri, rescan]);

  const createSample = useCallback(async () => {
    if (!scan) return;
    setError(null);
    setBusy(true);
    try {
      setScan(await activeStorageAdapter.createSampleWorkspace(scan.rootPath));
      setLastSyncedAt(new Date().toISOString());
      notify('Created sample channel with Video, Short & Post');
    } catch (e) {
      setError(formatErr(e, 'Failed creating sample workspace'));
    } finally {
      setBusy(false);
    }
  }, [scan, notify]);

  const createChannel = useCallback(async (input: { name: string; slug?: string; handle?: string; language: string }) => {
    if (!scan) throw new Error('Connect a root folder first.');
    const created = await activeStorageAdapter.createChannel(scan.rootPath, input);
    setScan(await activeStorageAdapter.scanWorkspace(scan.rootPath));
    notify(`Created channel "${created.name}"`);
    return created;
  }, [scan, notify]);

  const updateChannel = useCallback(async (meta: ChannelMeta) => {
    if (!scan) throw new Error('Connect a root folder first.');
    const saved = await activeStorageAdapter.updateChannelMeta(scan.rootPath, meta);
    setScan(await activeStorageAdapter.scanWorkspace(scan.rootPath));
    notify(`Saved channel "${saved.name}"`);
    return saved;
  }, [scan, notify]);

  const createItem = useCallback(async (input: { channelSlug: string; kind: ContentKind; title: string; slug?: string }) => {
    if (!scan) throw new Error('Connect a root folder first.');
    const created = await activeStorageAdapter.createItem(scan.rootPath, input);
    setScan(await activeStorageAdapter.scanWorkspace(scan.rootPath));
    notify(`Created ${created.kind} "${created.title}"`);
    return created;
  }, [scan, notify]);

  const updateItem = useCallback(async (meta: ContentItemMeta) => {
    if (!scan) throw new Error('Connect a root folder first.');
    const previous = scan;
    setError(null);
    // Optimistically reflect status/title/meta changes in 0ms for instant Kanban drag feedback
    setScan((curr) =>
      curr
        ? {
            ...curr,
            items: curr.items.map((it) =>
              it.channelSlug === meta.channelSlug && it.kind === meta.kind && it.slug === meta.slug
                ? { ...it, meta }
                : it,
            ),
          }
        : curr,
    );
    try {
      const saved = await activeStorageAdapter.updateItemMeta(previous.rootPath, meta);
      setScan(await activeStorageAdapter.scanWorkspace(previous.rootPath));
      notify(`Saved "${saved.title || saved.slug}"`);
      return saved;
    } catch (e) {
      setScan(previous);
      const msg = formatErr(e, 'Failed to update item');
      setError(msg);
      throw new Error(msg);
    }
  }, [scan, notify]);

  const applyMetaUpdates = useCallback(async (updates: ContentItemMeta[], toastMessage?: string) => {
    if (!scan || updates.length === 0) return;
    const previous = scan;
    const patchMap = new Map(updates.map((m) => [`${m.channelSlug}|${m.kind}|${m.slug}`, m]));
    setError(null);
    // Optimistically apply all position/status updates in 0ms so cards never snap back
    setScan((curr) =>
      curr
        ? {
            ...curr,
            items: curr.items.map((it) => {
              const next = patchMap.get(`${it.channelSlug}|${it.kind}|${it.slug}`);
              return next ? { ...it, meta: next } : it;
            }),
          }
        : curr,
    );
    try {
      for (const meta of updates) {
        await activeStorageAdapter.updateItemMeta(previous.rootPath, meta);
      }
      setScan(await activeStorageAdapter.scanWorkspace(previous.rootPath));
      if (toastMessage) notify(toastMessage);
    } catch (e) {
      setScan(previous);
      const msg = formatErr(e, 'Failed saving board order');
      setError(msg);
      throw new Error(msg);
    }
  }, [scan, notify]);

  const bulkSetStatus = useCallback(async (items: DiscoveredItem[], status: ContentStatus) => {
    if (!scan || items.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      for (const it of items) {
        await activeStorageAdapter.updateItemMeta(scan.rootPath, { ...it.meta, status });
      }
      setScan(await activeStorageAdapter.scanWorkspace(scan.rootPath));
      notify(`Updated ${items.length} item(s) to ${status}`);
    } catch (e) {
      setError(formatErr(e, 'Bulk update failed'));
    } finally {
      setBusy(false);
    }
  }, [scan, notify]);

  return (
    <WorkspaceContext.Provider
      value={{
        scan,
        recentRoots,
        busy,
        watchingLive,
        lastSyncedAt,
        error,
        inTauri,
        webFsSupported,
        clearError: () => setError(null),
        connectFolder,
        rescan,
        createSample,
        createChannel,
        updateChannel,
        createItem,
        updateItem,
        applyMetaUpdates,
        bulkSetStatus,
        toast,
        notify,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
