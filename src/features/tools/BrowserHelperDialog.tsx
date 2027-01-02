import { useState, useSyncExternalStore } from 'react';
import { Check, CheckCircle2, Copy, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  getExtensionStatus,
  pingExtension,
  subscribeExtensionStatus,
} from '@/lib/ytExtensionBridge';

const BROWSER_LINKS = [
  { name: 'Chrome', url: 'chrome://extensions' },
  { name: 'Edge', url: 'edge://extensions' },
  { name: 'Brave', url: 'brave://extensions' },
] as const;

export function BrowserHelperDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const ext = useSyncExternalStore(
    subscribeExtensionStatus,
    getExtensionStatus,
    () => ({ connected: false, version: null }),
  );

  const copyAddress = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      window.setTimeout(() => setCopiedUrl((prev) => (prev === url ? null : prev)), 1500);
    } catch {
      // Clipboard unavailable - user can still select & copy manually
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add the Free Browser Helper"
      description="Takes about 30 seconds. Lets ChannelDesk check public YouTube info directly from your browser."
    >
      <div className="flex flex-col gap-3 text-xs">
        <div className="space-y-4 max-h-[58vh] overflow-y-auto pr-1">
          {/* Live Connection Status */}
          {ext.connected ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Installed and connected (v{ext.version}). You are all set.</span>
            </div>
          ) : (
            <p className="text-muted-foreground leading-relaxed">
              When you use ChannelDesk in a web browser, YouTube often blocks requests coming from a shared website server. This tiny free add-on lets <strong className="text-foreground">your own browser</strong> look up public video and channel info instead, with no account needed.
            </p>
          )}

          {/* Simple Plain-English Steps */}
          <ol className="space-y-3">
            <li className="flex gap-2.5">
              <span className="w-5 h-5 rounded-md bg-secondary border border-border text-[0.6875rem] font-semibold text-foreground flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="font-semibold text-foreground">Download the tiny helper file</div>
                <p className="text-muted-foreground leading-relaxed">
                  Click <strong className="text-foreground">Download Helper (.zip)</strong> below to save <code className="font-mono text-foreground">channeldesk-helper.zip</code> (only 16 KB).
                </p>
              </div>
            </li>

            <li className="flex gap-2.5">
              <span className="w-5 h-5 rounded-md bg-secondary border border-border text-[0.6875rem] font-semibold text-foreground flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="font-semibold text-foreground">Unzip it to a folder you will keep</div>
                <p className="text-muted-foreground leading-relaxed">
                  Right-click the downloaded zip file, choose <strong className="text-foreground">Extract All</strong>, and save it somewhere safe (like your <strong className="text-foreground">Documents</strong> folder). Do not delete that folder later.
                </p>
              </div>
            </li>

            <li className="flex gap-2.5">
              <span className="w-5 h-5 rounded-md bg-secondary border border-border text-[0.6875rem] font-semibold text-foreground flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <div className="space-y-2 min-w-0 flex-1">
                <div className="font-semibold text-foreground">Open your browser&apos;s Extensions page</div>
                <p className="text-muted-foreground leading-relaxed">
                  Click to copy the address for your browser and paste it into a new tab:
                </p>
                <div className="space-y-1.5">
                  {BROWSER_LINKS.map(({ name, url }) => (
                    <Tooltip key={name} content={`Copy ${url}`} side="top">
                      <button
                        type="button"
                        onClick={() => void copyAddress(url)}
                        className="w-full h-8 px-2.5 rounded-md border border-border bg-secondary/60 hover:bg-accent text-foreground flex items-center justify-between gap-2 cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="font-medium w-12 shrink-0">{name}</span>
                          <code className="font-mono text-[0.65625rem] text-muted-foreground truncate">{url}</code>
                        </span>
                        {copiedUrl === url ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    </Tooltip>
                  ))}
                </div>
              </div>
            </li>

            <li className="flex gap-2.5">
              <span className="w-5 h-5 rounded-md bg-secondary border border-border text-[0.6875rem] font-semibold text-foreground flex items-center justify-center shrink-0 mt-0.5">
                4
              </span>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="font-semibold text-foreground">Turn on Developer mode &amp; pick the folder</div>
                <p className="text-muted-foreground leading-relaxed">
                  Switch on <strong className="text-foreground">Developer mode</strong> (top-right corner). Then click <strong className="text-foreground">Load unpacked</strong> (top-left) and select the unzipped folder that has <code className="font-mono text-foreground">manifest.json</code> inside.
                </p>
              </div>
            </li>

            <li className="flex gap-2.5">
              <span className="w-5 h-5 rounded-md bg-secondary border border-border text-[0.6875rem] font-semibold text-foreground flex items-center justify-center shrink-0 mt-0.5">
                5
              </span>
              <div className="space-y-1 min-w-0 flex-1">
                <div className="font-semibold text-foreground">Refresh ChannelDesk</div>
                <p className="text-muted-foreground leading-relaxed">
                  Come back to this tab and refresh once. The helper bar on live tools will turn green.
                </p>
              </div>
            </li>
          </ol>

          {/* Plain-English Safety Reassurance */}
          <div className="rounded-lg border border-border bg-secondary/50 p-3 flex items-start gap-2.5 text-muted-foreground leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong className="text-foreground">Safe &amp; private:</strong> This helper never asks for your password, never reads your browsing history or bookmarks, never uses your Google login, and limits checks to protect your connection (1-hour cache, max 3 fresh checks per hour).
            </span>
          </div>
        </div>

        {/* Sticky Footer Actions - always visible without scrolling */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => pingExtension()}
            className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Check Status
          </button>
          <a
            href="/downloads/channeldesk-helper.zip"
            download="channeldesk-helper.zip"
            className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 shrink-0" /> Download Helper (.zip)
          </a>
        </div>
      </div>
    </Dialog>
  );
}
