import { useCallback, useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen, Info, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { DesktopBadge, useDesktopOnly } from '@/components/ui/DesktopOnlyDialog';
import { Tooltip } from '@/components/ui/Tooltip';
import { AppUpdateCard } from '@/features/settings/AppUpdateCard';
import { FolderHealthCard } from '@/features/settings/FolderHealthCard';
import { isTauriRuntime } from '@/lib/storageAdapter';
import { formatDisplayPath } from '@/lib/utils';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

interface TrashEntry {
  name: string;
  path: string;
  targetHint: string;
}

function SettingsPage() {
  const { scan, recentRoots, busy, inTauri, webFsSupported, connectFolder, rescan, notify } = useWorkspace();
  const { openDesktopOnly } = useDesktopOnly();
  const canConnect = inTauri || webFsSupported;
  const [trash, setTrash] = useState<TrashEntry[]>([]);
  const [trashBusy, setTrashBusy] = useState(false);

  const loadTrash = useCallback(async () => {
    if (!scan || !isTauriRuntime()) {
      setTrash([]);
      return;
    }
    try {
      const list = await invoke<TrashEntry[]>('list_trash', { rootPath: scan.rootPath });
      setTrash(list);
    } catch {
      setTrash([]);
    }
  }, [scan]);

  useEffect(() => {
    void loadTrash();
  }, [loadTrash]);

  const handleRestore = async (entry: TrashEntry) => {
    if (!scan) return;
    setTrashBusy(true);
    try {
      await invoke('restore_trash_entry', { rootPath: scan.rootPath, entryName: entry.name });
      await rescan(true);
      await loadTrash();
      notify(`Restored "${entry.name}"`);
    } catch (e) {
      notify(typeof e === 'string' ? e : 'Could not restore item');
    } finally {
      setTrashBusy(false);
    }
  };

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Folders &amp; Storage</h1>
          <p className="text-xs text-muted-foreground mt-1 max-w-xl">
            All your channels, scripts, cover images, and notes live as regular folders on your computer or cloud drive — you always own your files.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {scan && (
            <Tooltip content="Check connected folder for new or edited files" side="bottom">
              <button type="button" disabled={busy} onClick={() => void rescan().then(() => loadTrash())} className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-xs text-foreground inline-flex items-center gap-1.5 cursor-pointer">
                <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${busy ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </Tooltip>
          )}
          <Tooltip content={canConnect ? 'Pick any folder on your PC or cloud drive' : 'Desktop App required on this browser'} side="bottom">
            <button
              type="button"
              disabled={busy}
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
              className={`h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${!canConnect ? 'opacity-60' : ''}`}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" /> Connect Folder
              {!canConnect && <span className="ml-0.5 text-[0.5625rem] font-mono uppercase opacity-80">Desktop</span>}
            </button>
          </Tooltip>
        </div>
      </header>

      {/* App Version & Scan-First Update Check */}
      <AppUpdateCard />

      {/* Instant Workspace & Cloud Drive Health Check */}
      {scan && <FolderHealthCard scan={scan} />}

      {/* Transparent Web vs Desktop Capabilities Notice */}
      <section className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs">
        <div className="flex items-center gap-2 font-medium text-foreground">
          <Info className="w-4 h-4 shrink-0 text-sky-500" />
          <span>Web Version vs. Desktop App ({inTauri ? 'Currently using Desktop App' : 'Currently in Web Preview'})</span>
        </div>
        <p className="text-[0.71875rem] text-muted-foreground">
          Full list of offline features, internet lookups, and limits is always available under <strong className="text-foreground">How It Works</strong> in the sidebar.
        </p>
      </section>

      {recentRoots.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4 space-y-2">
          <h2 className="text-xs font-medium text-muted-foreground">Recent Folders</h2>
          <div className="divide-y divide-border">
            {recentRoots.map((r) => (
              <div key={r} className="py-2 flex items-center justify-between gap-3 text-xs">
                <span className="font-mono text-foreground truncate">{formatDisplayPath(r)}</span>
                <button
                  type="button"
                  onClick={() => void connectFolder(r)}
                  className="h-7 px-2.5 rounded-sm border border-border text-[0.6875rem] text-foreground hover:bg-accent shrink-0 cursor-pointer"
                >
                  {scan?.rootPath === r ? 'Active' : 'Open'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recycle Bin (.trash/) Viewer — live on Desktop, greyed clickable preview on Web */}
      {!inTauri ? (
        <button
          type="button"
          onClick={() =>
            openDesktopOnly(
              'Recycle Bin (.trash)',
              'Inspecting and restoring deleted channel or video folders inside .trash requires the Windows Desktop App.',
            )
          }
          className="w-full text-left rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-2 text-xs opacity-60 hover:opacity-85 transition-opacity cursor-pointer"
        >
          <span className="flex items-center gap-2 font-medium text-foreground">
            <Trash2 className="w-4 h-4 text-rose-500 shrink-0" /> Recycle Bin (.trash) — 1-Click Restore
          </span>
          <DesktopBadge />
        </button>
      ) : scan && (
        <section className="rounded-xl border border-border bg-card p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-500" />
              <h2 className="font-medium text-foreground">Recycle Bin ({trash.length})</h2>
            </div>
            <span className="text-[0.65625rem] text-muted-foreground">Deleted folders land safely inside <code className="font-mono">.trash</code></span>
          </div>
          {trash.length === 0 ? (
            <p className="text-[0.71875rem] text-muted-foreground">Your recycle bin is empty.</p>
          ) : (
            <div className="divide-y divide-border">
              {trash.map((entry) => (
                <div key={entry.name} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-[0.6875rem] text-foreground truncate">{entry.name}</div>
                    <div className="text-[0.65625rem] text-muted-foreground">{entry.targetHint}</div>
                  </div>
                  <Tooltip content="Put this folder back where it came from" side="left">
                    <button
                      type="button"
                      disabled={trashBusy}
                      onClick={() => void handleRestore(entry)}
                      className="h-7 px-2.5 rounded-md border border-border bg-background hover:bg-accent text-[0.6875rem] text-foreground inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3 h-3 text-emerald-500" /> Restore
                    </button>
                  </Tooltip>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="space-y-2">
        <h2 className="text-xs font-medium text-muted-foreground">How Your Folder Is Organized (Universal — Works on Any Drive)</h2>
        <pre className="rounded-xl border border-border bg-card p-5 text-[0.71875rem] font-mono text-muted-foreground overflow-x-auto leading-relaxed">{`<Your-Connected-Folder>/
├── channels/       # Your own channels (counted on Dashboard & Content Board)
│   └── <channel>/
│       ├── assets/       # Banner & profile picture
│       ├── videos/       # Each video's lightweight info, script, cover & cloud links
│       ├── shorts/       # Same layout for Shorts
│       └── posts/        # Community posts & polls
├── watchlist/      # Competitor / study channels (kept separate)
└── .trash/         # Recycle folder (deleted items land here safely)`}</pre>
      </div>

      {/* Universal Cloud Drive Setup Guide */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-2.5 text-xs">
        <h2 className="text-sm font-semibold text-foreground">Best Setup for Google Drive, OneDrive, or Dropbox</h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-muted-foreground leading-relaxed">
          <li>Install your cloud drive&apos;s desktop app (e.g. <strong className="text-foreground">Google Drive for Desktop</strong>).</li>
          <li>Create <strong className="text-foreground">one lightweight data folder</strong> inside it, like <code className="font-mono text-foreground">My Drive/ChannelDesk-Data/</code>, and keep it available offline (titles, descriptions, tags, scripts, notes &amp; cover images — only a few MB even for 1,000 videos!).</li>
          <li>Store heavy raw <code className="font-mono text-foreground">.mp4</code> / <code className="font-mono text-foreground">.wav</code> files in a <strong className="text-foreground">separate cloud folder set to Online-only</strong>, and paste their links into each item&apos;s <strong className="text-foreground">Cloud File Links</strong> box inside the edit panel.</li>
          <li>Click <strong className="text-foreground">Connect Folder</strong> above and pick <code className="font-mono text-foreground">ChannelDesk-Data</code>. Changes sync both ways automatically on Desktop (or via refresh on Web).</li>
        </ol>
      </section>
    </div>
  );
}
