import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { Copy, Download, Image as ImageIcon, Loader2, Search, ThumbsUp } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';
import { useWorkspace } from '@/app/WorkspaceContext';
import { isTauriRuntime } from '@/lib/storageAdapter';
import { extractYouTubeVideoId } from '@/lib/tools';
import {
  lookupDislikeEstimate,
  lookupSearchIdeas,
  type DislikeEstimate,
} from '@/lib/ytLookupClient';

export function SearchIdeasTool() {
  const { notify } = useWorkspace();
  const [query, setQuery] = useState('');
  const [ideas, setIdeas] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const findIdeas = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      setIdeas(await lookupSearchIdeas(query));
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Could not fetch topic ideas.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-3.5 text-xs">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">Search Topic Ideas</h2>
        </div>
        <p className="text-[0.71875rem] text-muted-foreground">
          Type any topic to pull real live autocomplete phrases straight from YouTube search.
        </p>
      </div>

      <form onSubmit={(e) => void findIdeas(e)} className="space-y-2">
        <label className="block text-[0.6875rem] font-medium text-muted-foreground">
          Topic or Keyword Phrase
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); if (err) setErr(null); }}
            placeholder="Example: planet coaster 2 waterslide"
            className="flex-1 min-w-[220px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
          <button
            type="submit"
            disabled={busy || query.trim().length < 2}
            className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Find Ideas
          </button>
        </div>
      </form>

      {err && <div className="text-destructive text-[0.6875rem]">{err}</div>}

      {ideas.length > 0 && (
        <div className="divide-y divide-border rounded-lg border border-border bg-background">
          {ideas.map((idea) => (
            <div key={idea} className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-foreground truncate">{idea}</span>
              <Tooltip content="Copy suggestion" side="left">
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(idea).then(() => notify(`Copied "${idea}"`))}
                  className="h-6 px-2 rounded-sm bg-secondary hover:bg-accent border border-border text-[0.65625rem] text-foreground inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Copy className="w-3 h-3 text-muted-foreground shrink-0" /> Copy
                </button>
              </Tooltip>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function DislikeRatioTool() {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<DislikeEstimate | null>(null);

  const checkRatio = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setData(null);
    setBusy(true);
    try {
      setData(await lookupDislikeEstimate(url));
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Could not check video ratio.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-3.5 text-xs">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <ThumbsUp className="w-4 h-4 text-muted-foreground shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">Like / Dislike Estimator</h2>
        </div>
        <p className="text-[0.71875rem] text-muted-foreground">
          Checks community-estimated likes &amp; dislikes via ReturnYouTubeDislike (YouTube hides real dislikes privately).
        </p>
      </div>

      <form onSubmit={(e) => void checkRatio(e)} className="space-y-2">
        <label className="block text-[0.6875rem] font-medium text-muted-foreground">
          YouTube Video URL, Short Link, or 11-Character Video ID
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            value={url}
            onChange={(e) => { setUrl(e.target.value); if (err) setErr(null); }}
            placeholder="https://www.youtube.com/watch?v=... or /shorts/..."
            className="flex-1 min-w-[220px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
          <button
            type="submit"
            disabled={busy || !url.trim()}
            className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            Check Ratio
          </button>
        </div>
      </form>

      {err && <div className="text-destructive text-[0.6875rem]">{err}</div>}

      {data && (
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-border bg-background p-3">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Likes</div>
            <div className="text-lg font-semibold text-foreground font-mono tabular-nums mt-0.5">{data.likes.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Est. Dislikes</div>
            <div className="text-lg font-semibold text-foreground font-mono tabular-nums mt-0.5">{data.dislikes.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Rating</div>
            <div className="text-lg font-semibold text-foreground font-mono tabular-nums mt-0.5">{data.rating.toFixed(2)}/5</div>
          </div>
        </div>
      )}
    </section>
  );
}

export function ThumbnailDownloaderTool() {
  const { notify } = useWorkspace();
  const inTauri = isTauriRuntime();
  const [thumbUrl, setThumbUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const thumbId = extractYouTubeVideoId(thumbUrl);

  const downloadBest = async () => {
    if (!thumbId) { setErr('Paste a valid YouTube video or Short link first.'); return; }
    if (!inTauri) {
      window.open(`https://i.ytimg.com/vi/${thumbId}/maxresdefault.jpg`, '_blank', 'noreferrer');
      return;
    }
    setErr(null);
    setBusy(true);
    try {
      const targetPath = await saveDialog({
        title: 'Save Cover Image',
        defaultPath: `cover-${thumbId}.jpg`,
        filters: [{ name: 'JPEG Image', extensions: ['jpg'] }],
      });
      if (!targetPath) return;
      const variant = await invoke<string>('download_video_thumbnail', { videoUrl: thumbUrl, targetPath });
      notify(`Saved cover image (${variant})`);
    } catch (error) {
      setErr(typeof error === 'string' ? error : 'Could not save cover image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-muted-foreground shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">Cover Image / Thumbnail Downloader</h2>
        </div>
        <p className="text-[0.71875rem] text-muted-foreground">
          Paste any public YouTube video or Short link to preview every real resolution straight from YouTube’s CDN (i.ytimg.com).
        </p>
      </div>

      <div className="space-y-2">
        <label className="block text-[0.6875rem] font-medium text-muted-foreground">
          YouTube Video URL, Short Link, or 11-Character Video ID
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            value={thumbUrl}
            onChange={(e) => { setThumbUrl(e.target.value); if (err) setErr(null); }}
            placeholder="https://www.youtube.com/watch?v=... or /shorts/..."
            className="flex-1 min-w-[240px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
          <button
            type="button"
            disabled={busy || !thumbId}
            onClick={() => void downloadBest()}
            className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            {busy ? 'Saving...' : inTauri ? 'Save Highest Quality' : 'Open MaxRes JPG'}
          </button>
        </div>
      </div>

      {err && <div className="text-destructive text-[0.6875rem]">{err}</div>}

      {thumbId && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {([
            ['MaxRes (1280×720)', 'maxresdefault.jpg'],
            ['SD (640×480)', 'sddefault.jpg'],
            ['HQ (480×360)', 'hqdefault.jpg'],
            ['MQ (320×180)', 'mqdefault.jpg'],
          ] as const).map(([label, file]) => {
            const url = `https://i.ytimg.com/vi/${thumbId}/${file}`;
            return (
              <div key={file} className="rounded-lg border border-border bg-background p-2.5 space-y-2">
                <img src={url} alt={label} className="rounded-sm w-full aspect-video object-cover bg-secondary" />
                <div className="flex items-center justify-between gap-2 text-[0.6875rem]">
                  <span className="font-medium text-foreground truncate">{label}</span>
                  <a href={url} target="_blank" rel="noreferrer" className="text-sky-600 dark:text-sky-400 hover:underline shrink-0">
                    Open
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function ResearchTab() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SearchIdeasTool />
        <DislikeRatioTool />
      </div>
      <ThumbnailDownloaderTool />
    </div>
  );
}
