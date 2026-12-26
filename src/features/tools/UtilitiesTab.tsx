import { useState } from 'react';
import { Code2, Copy, Link2, Quote, Rss } from 'lucide-react';
import { DatePicker } from '@/components/ui/DatePicker';
import { Switch } from '@/components/ui/Switch';
import { buildApaCitation, buildEmbedCode, buildRssUrl, buildTimestampUrl } from '@/lib/tools';
import { useWorkspace } from '@/app/WorkspaceContext';

export type UtilitiesFocus = 'links' | 'apa' | 'all';

export function UtilitiesTab({ focus = 'all' }: { focus?: UtilitiesFocus }) {
  const { notify } = useWorkspace();

  const [tsUrl, setTsUrl] = useState('');
  const [tsMin, setTsMin] = useState('1');
  const [tsSec, setTsSec] = useState('30');
  const tsOut = buildTimestampUrl(tsUrl, (Number(tsMin) || 0) * 60 + (Number(tsSec) || 0));

  const [embUrl, setEmbUrl] = useState('');
  const [embW, setEmbW] = useState('560');
  const [embH, setEmbH] = useState('315');
  const [embPrivacy, setEmbPrivacy] = useState(true);
  const [embAutoplay, setEmbAutoplay] = useState(false);
  const embOut = buildEmbedCode(embUrl, {
    width: Number(embW) || 560,
    height: Number(embH) || 315,
    privacyEnhanced: embPrivacy,
    autoplay: embAutoplay,
  });

  const [rssId, setRssId] = useState('UCmO2MhBKRaRswFGYYY-9rSA');
  const rssOut = buildRssUrl(rssId);

  const [apaCh, setApaCh] = useState('');
  const [apaTitle, setApaTitle] = useState('');
  const [apaDate, setApaDate] = useState<string | null>('2026-12-23');
  const [apaUrl, setApaUrl] = useState('');
  const apaOut = buildApaCitation({ channel: apaCh, date: apaDate ?? '', title: apaTitle, url: apaUrl });

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`Copied ${label}`);
    } catch {
      notify('Could not copy to clipboard');
    }
  };

  const showAll = focus === 'all';
  const showLinks = showAll || focus === 'links';
  const showApa = showAll || focus === 'apa';

  return (
    <div className={showApa && !showLinks ? 'max-w-2xl text-xs' : 'grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs'}>
      {showLinks && (
      <>
      <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-sky-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Jump-to-Time Video Link</h2>
          </div>
          <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">
            Creates a shareable link that starts playing a YouTube video at the exact minute and second you choose.
          </p>
        </div>

        <Field label="YouTube Video Link" hint="Paste the full link from your browser address bar">
          <input value={tsUrl} onChange={(e) => setTsUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Start Minute">
            <input value={tsMin} onChange={(e) => setTsMin(e.target.value.replace(/[^\d]/g, ''))} placeholder="0" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
          </Field>
          <Field label="Start Second">
            <input value={tsSec} onChange={(e) => setTsSec(e.target.value.replace(/[^\d]/g, ''))} placeholder="30" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
          </Field>
        </div>

        <div className="mt-auto pt-1 space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Ready-to-Share Link</span>
          <OutputBox value={tsOut ?? 'Paste a YouTube video link above to generate your link'} disabled={!tsOut} onCopy={() => tsOut && void copy(tsOut, 'jump-to-time link')} />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Rss className="w-4 h-4 text-amber-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Auto-Update Feed Link</h2>
          </div>
          <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">
            Turns a channel or playlist into a live update link that news readers, Discord bots, and websites can follow automatically.
          </p>
        </div>

        <Field label="Channel ID or Playlist ID" hint="Find your Channel ID in YouTube → Settings → Advanced settings (starts with UC). Playlist IDs start with PL.">
          <input value={rssId} onChange={(e) => setRssId(e.target.value)} placeholder="UC... or PL..." className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
        </Field>

        <div className="mt-auto pt-1 space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Live Feed Address</span>
          <OutputBox value={rssOut ? rssOut.url : 'Enter a valid Channel ID (starts with UC) or Playlist ID (starts with PL)'} disabled={!rssOut} onCopy={() => rssOut && void copy(rssOut.url, 'feed link')} />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Put Video on a Website</h2>
          </div>
          <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">
            Creates a ready-made snippet you can paste into a blog, school page, or portfolio website.
          </p>
        </div>

        <Field label="YouTube Video Link">
          <input value={embUrl} onChange={(e) => setEmbUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Player Width (pixels)">
            <input value={embW} onChange={(e) => setEmbW(e.target.value.replace(/[^\d]/g, ''))} placeholder="560" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
          </Field>
          <Field label="Player Height (pixels)">
            <input value={embH} onChange={(e) => setEmbH(e.target.value.replace(/[^\d]/g, ''))} placeholder="315" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-0.5">
          <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
            <Switch checked={embPrivacy} onCheckedChange={setEmbPrivacy} ariaLabel="Extra privacy mode" />
            <span>Extra privacy (fewer tracking cookies)</span>
          </label>
          <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
            <Switch checked={embAutoplay} onCheckedChange={setEmbAutoplay} ariaLabel="Start playing automatically" />
            <span>Auto-play on open</span>
          </label>
        </div>

        <div className="mt-auto pt-1 space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Copy &amp; Paste into Your Website</span>
          <OutputBox value={embOut ?? 'Paste a YouTube video link above to create the website snippet'} disabled={!embOut} multiline onCopy={() => embOut && void copy(embOut, 'website player code')} />
        </div>
      </section>
      </>
      )}

      {showApa && (
      <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Quote className="w-4 h-4 text-fuchsia-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Video Credit / Citation</h2>
          </div>
          <p className="text-[0.71875rem] text-muted-foreground leading-relaxed">
            Writes a clean, properly formatted credit line when you reference a YouTube video in an article or report (APA 7 style).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Channel Name">
            <input value={apaCh} onChange={(e) => setApaCh(e.target.value)} placeholder="Example: Raat Ki Kahaniyan" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </Field>
          <div className="flex flex-col gap-1">
            <span className="text-[0.6875rem] text-muted-foreground">Upload Date</span>
            <DatePicker value={apaDate} onChange={setApaDate} ariaLabel="Video upload date" placeholder="Pick upload date" />
          </div>
        </div>

        <Field label="Video Title">
          <input value={apaTitle} onChange={(e) => setApaTitle(e.target.value)} placeholder="Exact title of the video" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </Field>

        <Field label="Video Link">
          <input value={apaUrl} onChange={(e) => setApaUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </Field>

        <div className="mt-auto pt-1 space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Formatted Credit Line</span>
          <OutputBox value={apaOut} onCopy={() => void copy(apaOut, 'video credit')} />
        </div>
      </section>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-[0.6875rem] font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="block text-[0.65625rem] text-muted-foreground/80 leading-snug">{hint}</span>}
    </label>
  );
}

function OutputBox({ value, disabled, multiline, onCopy }: { value: string; disabled?: boolean; multiline?: boolean; onCopy: () => void }) {
  return (
    <div className="rounded-lg border border-border bg-background p-2.5 flex items-start justify-between gap-2">
      <div className={`font-mono text-[0.6875rem] break-all flex-1 ${disabled ? 'text-muted-foreground' : 'text-foreground'} ${multiline ? 'whitespace-pre-wrap' : 'truncate'}`}>
        {value}
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onCopy}
        className="h-6 px-2 rounded-sm bg-secondary hover:bg-accent border border-border text-[0.65625rem] text-foreground inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-35"
      >
        <Copy className="w-3 h-3 text-sky-500" /> Copy
      </button>
    </div>
  );
}
