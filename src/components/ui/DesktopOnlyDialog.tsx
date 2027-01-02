import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Download, Monitor } from 'lucide-react';
import { Dialog } from './Dialog';

const RELEASE_URL = 'https://github.com/arnav-1124/channel-desk/releases/latest';

interface DesktopOnlyState {
  feature: string;
  reason: string;
}

interface DesktopOnlyCtx {
  openDesktopOnly: (feature: string, reason?: string) => void;
}

const DesktopOnlyContext = createContext<DesktopOnlyCtx>({
  openDesktopOnly: () => {},
});

const DEFAULT_REASON =
  'Web browsers restrict direct disk access, background folder watching, running local media tools, and unauthenticated YouTube channel imports. Download the free Windows Desktop App (3.3 MB) to unlock this feature locally.';

export function DesktopOnlyProvider({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<DesktopOnlyState | null>(null);

  const openDesktopOnly = useCallback((feature: string, reason?: string) => {
    setInfo({ feature, reason: reason ?? DEFAULT_REASON });
  }, []);

  return (
    <DesktopOnlyContext.Provider value={{ openDesktopOnly }}>
      {children}
      <Dialog
        open={Boolean(info)}
        onOpenChange={(open) => {
          if (!open) setInfo(null);
        }}
        title={info ? `${info.feature} (Desktop App Only)` : 'Desktop App Only'}
        description="This feature only works in the free ChannelDesk Windows Desktop App."
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-lg border border-border bg-secondary/50 p-3.5 flex items-start gap-2.5 text-muted-foreground leading-relaxed">
            <Monitor className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <span>{info?.reason ?? DEFAULT_REASON}</span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setInfo(null)}
              className="h-8 px-3 rounded-md border border-border bg-card hover:bg-accent text-foreground cursor-pointer"
            >
              Got it
            </button>
            <a
              href={RELEASE_URL}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 shrink-0" /> Download Desktop App
            </a>
          </div>
        </div>
      </Dialog>
    </DesktopOnlyContext.Provider>
  );
}

export function useDesktopOnly() {
  return useContext(DesktopOnlyContext);
}

export function DesktopBadge() {
  return (
    <span className="inline-flex items-center px-1.5 py-px rounded-sm border border-border bg-secondary text-[0.5625rem] font-mono uppercase tracking-wider text-muted-foreground shrink-0">
      Desktop
    </span>
  );
}
