import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen, RefreshCw } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const { scan, recentRoots, busy, connectFolder, rescan } = useWorkspace();

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Folders &amp; Data Contract</h1>
          <p className="text-xs text-ink-secondary mt-1">
            Zero lock-in. Every channel and video lives as readable files on any local or cloud-synced drive.
          </p>
        </div>
        <div className="flex gap-2">
          {scan && (
            <button type="button" disabled={busy} onClick={() => void rescan()} className="h-8 px-3 rounded-md border border-border-subtle bg-elevated text-xs inline-flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Rescan
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => void connectFolder()} className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
            <FolderOpen className="w-3.5 h-3.5" /> Connect Folder
          </button>
        </div>
      </header>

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

      <pre className="rounded-xl border border-border-subtle bg-surface p-5 text-[11.5px] font-mono text-ink-secondary overflow-x-auto leading-relaxed">{`<Any-Drive-Root>/
└── channels/
    └── <channel-slug>/
        ├── channel.json          # Optional defaults (tags, footer, language)
        ├── assets/               # Shared logos, banners, intros
        ├── videos/<item-slug>/   # meta.json, review.json, script.md, *.mp4, *.srt, thumb*.png
        ├── shorts/<item-slug>/   # Same flexible layout (9:16)
        └── posts/<item-slug>/    # Community posts, polls, images`}</pre>
    </div>
  );
}
