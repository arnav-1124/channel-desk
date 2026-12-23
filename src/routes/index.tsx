import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { AlertCircle, FolderOpen, RefreshCw } from 'lucide-react';
import { isTauriRuntime, pickWorkspaceFolder, scanWorkspaceFolder } from '@/lib/tauriApi';
import type { WorkspaceScan } from '@/lib/schemas';

export const Route = createFileRoute('/')({
  component: OverviewPage,
});

function OverviewPage() {
  const [scan, setScan] = useState<WorkspaceScan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inTauri = isTauriRuntime();

  const handleConnect = async () => {
    setError(null);
    setBusy(true);
    try {
      const folder = await pickWorkspaceFolder();
      if (!folder) return;
      const result = await scanWorkspaceFolder(folder);
      setScan(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to connect folder');
    } finally {
      setBusy(false);
    }
  };

  const handleRescan = async () => {
    if (!scan) return;
    setError(null);
    setBusy(true);
    try {
      setScan(await scanWorkspaceFolder(scan.rootPath));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rescan failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
          <p className="text-xs text-ink-secondary mt-1">
            Connect any folder on any local or cloud-synced drive to manage videos, shorts, posts, SEO &amp; upload packs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {scan && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRescan()}
              className="h-8 px-3 rounded-md border border-border-subtle bg-elevated text-xs text-ink-primary hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span>Rescan</span>
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConnect()}
            className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{scan ? 'Switch Folder' : 'Connect Folder'}</span>
          </button>
        </div>
      </header>

      {!inTauri && (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Running in browser preview mode. Native folder scanning runs inside the desktop shell via{' '}
            <code className="font-mono">npm run tauri dev</code>.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!scan ? (
        <div className="rounded-xl border border-dashed border-border-subtle bg-surface p-10 text-center space-y-2">
          <p className="text-sm font-medium text-ink-primary">No channel folder connected yet</p>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Expected flexible structure: <code className="text-ink-secondary">channels/&lt;slug&gt;/videos|shorts|posts/&lt;item&gt;/</code>.
            Missing <code className="text-ink-secondary">meta.json</code> files are handled cleanly as drafts.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Channels" value={scan.channels.length} />
            <StatCard label="Items Discovered" value={scan.items.length} />
            <StatCard label="Warnings" value={scan.warnings.length + scan.items.reduce((s, i) => s + i.warnings.length, 0)} />
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 text-xs">
            <div className="text-ink-muted mb-1">Connected Root</div>
            <div className="font-mono text-ink-primary break-all">{scan.rootPath}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border-subtle bg-surface p-4">
      <div className="text-[11px] text-ink-muted uppercase tracking-wider">{label}</div>
      <div className="text-2xl font-semibold mt-1 tabular-nums">{value}</div>
    </div>
  );
}
