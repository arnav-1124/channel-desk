import { useEffect, useState, useSyncExternalStore } from 'react';
import { CheckCircle2, Download, Puzzle, RefreshCw } from 'lucide-react';
import { BrowserHelperDialog } from '@/features/tools/BrowserHelperDialog';
import { isTauriRuntime } from '@/lib/storageAdapter';
import {
  getExtensionStatus,
  pingExtension,
  subscribeExtensionStatus,
} from '@/lib/ytExtensionBridge';

export function ExtensionStatusCard() {
  const [installOpen, setInstallOpen] = useState(false);
  const ext = useSyncExternalStore(
    subscribeExtensionStatus,
    getExtensionStatus,
    () => ({ connected: false, version: null }),
  );

  useEffect(() => {
    pingExtension();
  }, []);

  if (isTauriRuntime()) return null;

  if (ext.connected) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Browser Helper v{ext.version} active (home IP, no cookies, max 3 live lookups/hr, 1h cache).</span>
        </div>
        <span className="font-mono text-[0.625rem] px-2 py-0.5 rounded-md border border-emerald-500/30 bg-background text-emerald-700 dark:text-emerald-300">
          Direct Mode
        </span>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="w-7 h-7 shrink-0 rounded-md border border-border bg-secondary flex items-center justify-center mt-0.5">
            <Puzzle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="font-semibold text-foreground">
              Browser Helper not connected yet (using cloud server)
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Browsers cannot auto-install extensions. Add <strong>ChannelDesk Helper</strong> in Chrome, Edge, or Brave so checks run from your own IP instead of a blocked cloud IP (cached 1h, max 3 live lookups/hr).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => pingExtension()}
            className="h-8 px-2.5 rounded-md border border-border bg-card hover:bg-accent text-foreground inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Re-check
          </button>
          <button
            type="button"
            onClick={() => setInstallOpen(true)}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            How to Install
          </button>
          <a
            href="/downloads/channeldesk-helper.zip"
            download="channeldesk-helper.zip"
            className="h-8 px-3 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 shrink-0" /> Helper (.zip)
          </a>
        </div>
      </div>

      <BrowserHelperDialog open={installOpen} onOpenChange={setInstallOpen} />
    </>
  );
}
