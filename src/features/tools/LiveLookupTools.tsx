import { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, Info, Loader2, Search, ShieldAlert } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import {
  lookupPublicChannel,
  lookupPublicVideo,
  type PublicChannelData,
  type PublicVideoData,
} from '@/lib/ytLookupClient';

function CopyChip({ value, label }: { value: string; label?: string }) {
  const { notify } = useWorkspace();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        notify(`Copied ${label ?? value.slice(0, 28)}`);
        window.setTimeout(() => setCopied(false), 1200);
      }}
      className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-[0.6875rem] text-foreground inline-flex items-center gap-1 cursor-pointer shrink-0"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-sky-500" />}
      {label ?? (copied ? 'Copied' : 'Copy')}
    </button>
  );
}

function fmtDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

export function TagExtractorTool() {
  const { notify } = useWorkspace();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicVideoData | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await lookupPublicVideo(input);
      setData(res);
      setSelected(new Set(res.keywords));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setBusy(false);
    }
  };

  const toggle = (tag: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <form onSubmit={(e) => void run(e)} className="flex flex-wrap gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste YouTube video or Short link (e.g. https://www.youtube.com/watch?v=...)"
          className="flex-1 min-w-[260px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Extract Tags
        </button>
      </form>

      {error && <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">{error}</div>}

      {data && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-background p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-sm text-foreground truncate">{data.title}</div>
              <div className="text-[0.6875rem] text-muted-foreground mt-0.5">
                {data.channelName} · {data.keywords.length} video tags found
              </div>
            </div>
            {data.keywords.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <CopyChip value={[...selected].join(', ')} label={`Copy Selected (${selected.size})`} />
                <CopyChip value={data.keywords.join(', ')} label="Copy All" />
              </div>
            )}
          </div>

          {data.keywords.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-5 text-center text-muted-foreground">
              This video has no hidden tags set by its creator.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {data.keywords.map((tag) => {
                const active = selected.has(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggle(tag)}
                    className={`px-2.5 py-1 rounded-md border text-[0.71875rem] cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary font-medium'
                        : 'bg-background text-muted-foreground border-border hover:text-foreground'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          )}

          {data.hashtags.length > 0 && (
            <div className="pt-2 border-t border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">Hashtags in Description ({data.hashtags.length})</span>
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(data.hashtags.join(' ')).then(() => notify('Copied hashtags'))}
                  className="text-[0.6875rem] text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Copy Hashtags
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {data.hashtags.map((h) => (
                  <span key={h} className="px-2 py-0.5 rounded-sm bg-sky-500/12 border border-sky-500/25 text-sky-700 dark:text-sky-300 text-[0.6875rem]">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function VideoDataViewerTool() {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicVideoData | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      setData(await lookupPublicVideo(input));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <form onSubmit={(e) => void run(e)} className="flex flex-wrap gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste YouTube video or Short link..."
          className="flex-1 min-w-[260px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Info className="w-4 h-4" />}
          Inspect Video
        </button>
      </form>

      {error && <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">{error}</div>}

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <Stat label="Views" value={data.viewCount.toLocaleString()} />
            <Stat label="Length" value={fmtDuration(data.durationSeconds)} />
            <Stat label="Published" value={data.publishDate ? data.publishDate.slice(0, 10) : '—'} />
            <Stat label="Category" value={data.category || '—'} />
          </div>

          <div className="rounded-lg border border-border bg-background p-4 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{data.title}</h3>
                <div className="text-[0.6875rem] text-muted-foreground font-mono mt-0.5">
                  {data.channelName} · ID: {data.id} · Channel: {data.channelId}
                </div>
              </div>
              <CopyChip value={data.title} label="Copy Title" />
            </div>
            <div className="flex flex-wrap gap-2 text-[0.6875rem]">
              <span className="px-2 py-0.5 rounded-sm bg-secondary border border-border text-foreground">
                Family Safe: {data.isFamilySafe === null ? 'Unknown' : data.isFamilySafe ? 'Yes' : 'No'}
              </span>
              <span className="px-2 py-0.5 rounded-sm bg-secondary border border-border text-foreground">
                Live Content: {data.isLive ? 'Yes' : 'No'}
              </span>
              <span className="px-2 py-0.5 rounded-sm bg-secondary border border-border text-foreground">
                Tags: {data.keywords.length}
              </span>
            </div>
            <pre className="p-3 rounded-md bg-card border border-border font-mono text-[0.6875rem] text-muted-foreground whitespace-pre-wrap max-h-60 overflow-y-auto">
              {data.description || '(No description)'}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}

export function ChannelIdFinderTool() {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicChannelData | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      setData(await lookupPublicChannel(input));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <form onSubmit={(e) => void run(e)} className="flex flex-wrap gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter @handle or channel URL (e.g. @YouTube)"
          className="flex-1 min-w-[260px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Find Channel Info
        </button>
      </form>

      {error && <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">{error}</div>}

      {data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background p-4">
            {data.avatarUrl && <img src={data.avatarUrl} alt={data.name} className="w-12 h-12 rounded-full border border-border object-cover" />}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-foreground">{data.name}</div>
              <div className="text-[0.6875rem] text-muted-foreground">
                {[data.subscriberText, data.videoCountText].filter(Boolean).join(' · ') || 'Public channel'}
              </div>
            </div>
            {data.vanityUrl && (
              <a href={data.vanityUrl} target="_blank" rel="noreferrer" className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1">
                Open <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="space-y-2">
            <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Permanent Channel ID</div>
                <div className="font-mono text-sm font-semibold text-foreground truncate">{data.channelId}</div>
              </div>
              <CopyChip value={data.channelId} label="Copy ID" />
            </div>
            <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Live RSS Feed URL</div>
                <div className="font-mono text-[0.6875rem] text-foreground truncate">{data.rssUrl}</div>
              </div>
              <CopyChip value={data.rssUrl} label="Copy RSS" />
            </div>
          </div>

          {data.keywords.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground font-medium">Channel Keywords ({data.keywords.length})</span>
                <CopyChip value={data.keywords.join(', ')} label="Copy All" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {data.keywords.map((k) => (
                  <span key={k} className="px-2 py-0.5 rounded-sm bg-secondary border border-border text-foreground text-[0.6875rem]">{k}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function MonetizationSignalTool() {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PublicVideoData | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      setData(await lookupPublicVideo(input));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <form onSubmit={(e) => void run(e)} className="flex flex-wrap gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste YouTube video link to inspect public ad signals..."
          className="flex-1 min-w-[260px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Check Signal
        </button>
      </form>

      {error && <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">{error}</div>}

      {data && (
        <div className="space-y-3">
          <div
            className={`rounded-lg border p-4 flex items-start gap-2.5 ${
              data.monetizationSignal.detected
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
            }`}
          >
            {data.monetizationSignal.detected ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />}
            <div className="space-y-1">
              <div className="font-semibold text-sm">{data.monetizationSignal.confidence}</div>
              <div className="text-[0.6875rem] opacity-90">{data.title} — {data.channelName}</div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-background p-4 space-y-1.5">
            <div className="font-medium text-foreground">Exact Evidence Found on Public Page:</div>
            {data.monetizationSignal.evidence.length === 0 ? (
              <p className="text-muted-foreground">No ad-serving markers were included in this public page response. YouTube sometimes omits ad slots based on region, viewer, or video status — only YouTube Studio shows official monetization status.</p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                {data.monetizationSignal.evidence.map((ev) => (
                  <li key={ev}>{ev}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-base font-semibold font-mono text-foreground mt-0.5 tabular-nums truncate">{value}</div>
    </div>
  );
}
