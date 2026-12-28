import { useState } from 'react';
import { openUrl } from '@tauri-apps/plugin-opener';
import { ArrowUpCircle, CheckCircle2, Download, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { checkLatestRelease, getAppVersion, type UpdateCheckResult } from '@/lib/appUpdater';
import { isTauriRuntime } from '@/lib/storageAdapter';

function fmtMb(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AppUpdateCard() {
  const currentVersion = getAppVersion();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    setError(null);
    setDismissed(false);
    try {
      setResult(await checkLatestRelease(currentVersion));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : 'Could not check for updates right now.');
    } finally {
      setChecking(false);
    }
  };

  const openDownload = async (url: string) => {
    if (isTauriRuntime()) {
      await openUrl(url);
    } else {
      window.open(url, '_blank', 'noreferrer');
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <ArrowUpCircle className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>App Version &amp; Updates</span>
            <span className="px-1.5 py-px rounded-sm border border-border bg-background font-mono text-[0.65625rem] text-muted-foreground">
              v{currentVersion}
            </span>
          </div>
          <p className="text-[0.6875rem] text-muted-foreground">
            Scans GitHub Releases for a newer version — nothing downloads or installs unless you choose to.
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={() => void handleCheck()}
          className="h-8 px-3.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" /> : <RefreshCw className="w-3.5 h-3.5 text-cyan-500" />}
          {checking ? 'Checking...' : 'Check for Updates'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">
          {error}
        </div>
      )}

      {result && !result.hasUpdate && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            You are on the latest version (<strong>v{result.currentVersion}</strong>)
            {result.publishedAt ? ` · released ${result.publishedAt}` : ''}.
          </span>
        </div>
      )}

      {result && result.hasUpdate && !dismissed && (
        <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-sky-700 dark:text-sky-300">
              Update Available: v{result.currentVersion} → v{result.latestVersion}
              {result.publishedAt ? <span className="font-normal opacity-80"> · {result.publishedAt}</span> : null}
            </div>
            {result.installerName && (
              <span className="font-mono text-[0.65625rem] text-sky-700 dark:text-sky-300">
                {result.installerName} {result.installerSizeBytes ? `(${fmtMb(result.installerSizeBytes)})` : ''}
              </span>
            )}
          </div>
          {result.releaseNotes && (
            <p className="text-[0.6875rem] text-foreground/85 whitespace-pre-line line-clamp-4">{result.releaseNotes}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void openDownload(result.downloadUrl)}
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download &amp; Install v{result.latestVersion}
            </button>
            <button
              type="button"
              onClick={() => void openDownload(result.releaseUrl)}
              className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Release Notes
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="h-8 px-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Not now
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
