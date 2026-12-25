import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen, Info, RefreshCw } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const { scan, recentRoots, busy, inTauri, connectFolder, rescan } = useWorkspace();

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Folders &amp; Storage</h1>
          <p className="text-xs text-ink-secondary mt-1">
            All your channels, scripts, cover images, and notes live as regular folders on your computer or cloud drive — you always own your files.
          </p>
        </div>
        <div className="flex gap-2">
          {scan && (
            <button type="button" disabled={busy} onClick={() => void rescan()} className="h-8 px-3 rounded-md border border-border-subtle bg-elevated text-xs inline-flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Refresh
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => void connectFolder()} className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
            <FolderOpen className="w-3.5 h-3.5" /> Connect Folder
          </button>
        </div>
      </header>

      {/* Transparent Web vs Desktop Capabilities Notice */}
      <section className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 space-y-2 text-xs">
        <div className="flex items-center gap-2 font-medium text-sky-200">
          <Info className="w-4 h-4 shrink-0" />
          <span>Web Version vs. Desktop App ({inTauri ? 'Currently using Desktop App' : 'Currently in Web Preview'})</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11.5px] text-ink-secondary pt-1">
          <div className="space-y-1">
            <div className="font-medium text-white">Works on Both Web &amp; Desktop</div>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Dashboard charts &amp; filters</li>
              <li>Content Board, Calendar &amp; Edit Panel</li>
              <li>1-click Copy buttons &amp; Multi-format Exports</li>
              <li>Creator Tools, Calculators &amp; Studio Reports</li>
            </ul>
          </div>
          <div className="space-y-1">
            <div className="font-medium text-white">Desktop App Only</div>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Automatic 2-way folder sync</li>
              <li>Direct YouTube @handle channel importing</li>
              <li>Attaching, moving &amp; recycling local video files</li>
              <li>Optional local video/audio utilities (future)</li>
            </ul>
          </div>
        </div>
      </section>

      {recentRoots.length > 0 && (
        <section className="rounded-xl border border-border-subtle bg-surface p-4 space-y-2">
          <h2 className="text-xs font-medium text-ink-secondary">Recent Folders</h2>
          <div className="divide-y divide-border-subtle">
            {recentRoots.map((r) => (
              <div key={r} className="py-2 flex items-center justify-between gap-3 text-xs">
                <span className="font-mono text-ink-primary truncate">{r}</span>
                <button
                  type="button"
                  onClick={() => void connectFolder(r)}
                  className="h-7 px-2.5 rounded border border-border-subtle text-[11px] hover:bg-white/[0.06] shrink-0 cursor-pointer"
                >
                  {scan?.rootPath === r ? 'Active' : 'Open'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-2">
        <h2 className="text-xs font-medium text-ink-secondary">How Your Folder Is Organized (Universal — Works on Any Drive)</h2>
        <pre className="rounded-xl border border-border-subtle bg-surface p-5 text-[11.5px] font-mono text-ink-secondary overflow-x-auto leading-relaxed">{`<Your-Connected-Folder>/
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
      <section className="rounded-xl border border-border-subtle bg-surface p-5 space-y-2.5 text-xs">
        <h2 className="text-sm font-semibold text-white">Best Setup for Google Drive, OneDrive, or Dropbox</h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-ink-secondary leading-relaxed">
          <li>Install your cloud drive&apos;s desktop app (e.g. <strong className="text-white">Google Drive for Desktop</strong>).</li>
          <li>Create <strong className="text-white">one lightweight data folder</strong> inside it, like <code className="font-mono text-white">My Drive/ChannelDesk-Data/</code>, and keep it available offline (titles, descriptions, tags, scripts, notes &amp; cover images — only a few MB even for 1,000 videos!).</li>
          <li>Store heavy raw <code className="font-mono text-ink-primary">.mp4</code> / <code className="font-mono text-ink-primary">.wav</code> files in a <strong className="text-white">separate cloud folder set to Online-only</strong>, and paste their links into each item&apos;s <strong className="text-white">Cloud File Links</strong> box inside the edit panel.</li>
          <li>Click <strong className="text-white">Connect Folder</strong> above and pick <code className="font-mono text-white">ChannelDesk-Data</code>. Changes sync both ways automatically on Desktop (or via refresh on Web) — works identically on any user&apos;s computer!</li>
        </ol>
      </section>
    </div>
  );
}
