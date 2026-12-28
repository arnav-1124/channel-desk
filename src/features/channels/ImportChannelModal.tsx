import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { CheckCircle2, CloudDownload, Loader2 } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Switch';
import { isTauriRuntime } from '@/lib/storageAdapter';

interface ImportProgress {
  stage: string;
  current: number;
  total: number;
  message: string;
}

interface ImportSummary {
  channelSlug: string;
  channelName: string;
  handle: string;
  videosImported: number;
  shortsImported: number;
  thumbnailsDownloaded: number;
  gotBanner: boolean;
  gotAvatar: boolean;
}

export function ImportChannelModal({
  open,
  onOpenChange,
  rootPath,
  defaultRole = 'owned',
  initialHandle = '',
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rootPath: string;
  defaultRole?: 'owned' | 'watchlist';
  initialHandle?: string;
  onImported: (channelSlug: string, role: 'owned' | 'watchlist', summaryText: string) => Promise<void>;
}) {
  const [handle, setHandle] = useState(initialHandle);
  const [role, setRole] = useState<'owned' | 'watchlist'>(defaultRole);
  const [maxVideos, setMaxVideos] = useState('30');
  const [maxShorts, setMaxShorts] = useState('30');
  const [includeThumbs, setIncludeThumbs] = useState(true);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportSummary | null>(null);

  useEffect(() => {
    if (open) {
      setRole(defaultRole);
      if (initialHandle) setHandle(initialHandle);
    }
  }, [open, defaultRole, initialHandle]);

  useEffect(() => {
    if (!open || !isTauriRuntime()) return;
    let unlisten: (() => void) | null = null;
    listen<ImportProgress>('import-progress', (ev) => {
      setProgress(ev.payload);
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, [open]);

  const handleClose = (next: boolean) => {
    if (running) return;
    setError(null);
    setResult(null);
    setProgress(null);
    onOpenChange(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isTauriRuntime()) {
      setError('Open ChannelDesk desktop app to import a YouTube channel into your folder.');
      return;
    }
    setError(null);
    setResult(null);
    setRunning(true);
    setProgress({ stage: 'channel', current: 0, total: 1, message: 'Connecting to YouTube...' });

    try {
      const summary = await invoke<ImportSummary>('import_channel_by_handle', {
        rootPath,
        handle,
        maxVideos: Math.max(0, Math.min(200, Number(maxVideos) || 0)),
        maxShorts: Math.max(0, Math.min(200, Number(maxShorts) || 0)),
        includeThumbnails: includeThumbs,
        role,
      });
      setResult(summary);
      const parts = [
        `${summary.videosImported} video${summary.videosImported === 1 ? '' : 's'}`,
        `${summary.shortsImported} Short${summary.shortsImported === 1 ? '' : 's'}`,
      ];
      await onImported(summary.channelSlug, role, `Imported ${summary.channelName}: ${parts.join(', ')}`);
    } catch (err) {
      setError(typeof err === 'string' ? err : err instanceof Error ? err.message : 'Import failed. Check the @handle and try again.');
    } finally {
      setRunning(false);
    }
  };

  const pct =
    progress && progress.total > 0 ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={handleClose}
      title="Import Channel from YouTube"
      description="Copies a public channel's banner, profile picture, recent videos, Shorts, tags, and cover images into your folder — no login needed."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-background p-1">
          {([
            ['owned', 'My Channel'],
            ['watchlist', 'Watchlist (Study)'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              disabled={running}
              onClick={() => setRole(val)}
              className={`h-8 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                role === val ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <span className="text-[0.6875rem] font-medium text-muted-foreground">Channel @handle or Link</span>
          <input
            autoFocus
            disabled={running}
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder={role === 'watchlist' ? '@aquadroppov or https://www.youtube.com/@handle' : '@yourchannel or https://www.youtube.com/@handle'}
            className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring disabled:opacity-50"
          />
          <span className="block text-[0.65625rem] text-muted-foreground">
            {role === 'watchlist'
              ? 'Stored separately in your Watchlist folder so it never mixes with your own Dashboard stats.'
              : 'Safe for your own channel — reads public pages gently with no login or cookies.'}
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Recent Videos (max 200)</span>
            <input
              disabled={running}
              value={maxVideos}
              onChange={(e) => setMaxVideos(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="30"
              className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground disabled:opacity-50"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] font-medium text-muted-foreground">Recent Shorts (max 200)</span>
            <input
              disabled={running}
              value={maxShorts}
              onChange={(e) => setMaxShorts(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="30"
              className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground disabled:opacity-50"
            />
          </label>
        </div>
        <p className="text-[0.65625rem] text-muted-foreground leading-relaxed">
          Tip for channels with 90+ uploads: set Videos/Shorts up to <strong className="text-foreground">200</strong> to pull your back-catalog automatically instead of typing items by hand. Toggle off cover downloads below if you want an extra-fast first import.
        </p>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5 cursor-pointer">
          <div>
            <div className="text-foreground font-medium">Download Cover Images</div>
            <div className="text-[0.65625rem] text-muted-foreground">Saves each video and Short&apos;s thumbnail right into its folder</div>
          </div>
          <Switch
            checked={includeThumbs}
            onCheckedChange={setIncludeThumbs}
            ariaLabel="Download cover images"
          />
        </label>

        {running && progress && (
          <div className="rounded-lg border border-border bg-background p-3 space-y-2">
            <div className="flex items-center justify-between text-[0.6875rem]">
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                {progress.message}
              </span>
              <span className="font-mono text-muted-foreground">{pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div className="h-full bg-sky-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive leading-relaxed">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold text-emerald-700 dark:text-emerald-300">{result.channelName} imported!</div>
              <div className="text-[0.6875rem]">
                {result.videosImported} videos · {result.shortsImported} Shorts · {result.thumbnailsDownloaded} cover images
                {result.gotBanner ? ' · Banner' : ''}
                {result.gotAvatar ? ' · Profile pic' : ''}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={running}
            onClick={() => handleClose(false)}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground text-xs cursor-pointer disabled:opacity-40"
          >
            {result ? 'Done' : 'Cancel'}
          </button>
          {!result && (
            <button
              type="submit"
              disabled={running || !handle.trim()}
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              {running ? 'Importing...' : 'Start Import'}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
