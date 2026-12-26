import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { Copy, Download, Image as ImageIcon, Loader2, Search, ThumbsUp } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';
import { useWorkspace } from '@/app/WorkspaceContext';
import { isTauriRuntime } from '@/lib/storageAdapter';
import { extractYouTubeVideoId } from '@/lib/tools';

interface DislikeInfo {
  id: string;
  likes: number;
  dislikes: number;
  rating: number;
  viewCount: number;
}

export function ResearchTab() {
  const { notify } = useWorkspace();
  const inTauri = isTauriRuntime();

  // Search Ideas
  const [query, setQuery] = useState('');
  const [ideas, setIdeas] = useState<string[]>([]);
  const [ideasBusy, setIdeasBusy] = useState(false);
  const [ideasErr, setIdeasErr] = useState<string | null>(null);

  // Thumbnail Downloader
  const [thumbUrl, setThumbUrl] = useState('');
  const [thumbBusy, setThumbBusy] = useState(false);
  const [thumbErr, setThumbErr] = useState<string | null>(null);
  const thumbId = extractYouTubeVideoId(thumbUrl);

  // Dislike Estimator
  const [ratioUrl, setRatioUrl] = useState('');
  const [ratioBusy, setRatioBusy] = useState(false);
  const [ratioErr, setRatioErr] = useState<string | null>(null);
  const [ratioData, setRatioData] = useState<DislikeInfo | null>(null);

  const findIdeas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inTauri) {
      setIdeasErr('Search suggestions require the Desktop App (see How It Works).');
      return;
    }
    setIdeasErr(null);
    setIdeasBusy(true);
    try {
      const list = await invoke<string[]>('fetch_search_suggestions', { query });
      setIdeas(list);
    } catch (err) {
      setIdeasErr(typeof err === 'string' ? err : 'Could not fetch topic ideas.');
    } finally {
      setIdeasBusy(false);
    }
  };

  const downloadThumb = async () => {
    if (!thumbId) {
      setThumbErr('Paste a valid YouTube video or Short link first.');
      return;
    }
    if (!inTauri) {
      setThumbErr('Direct cover saving requires the Desktop App.');
      return;
    }
    setThumbErr(null);
    setThumbBusy(true);
    try {
      const targetPath = await saveDialog({
        title: 'Save Cover Image',
        defaultPath: `cover-${thumbId}.jpg`,
        filters: [{ name: 'JPEG Image', extensions: ['jpg'] }],
      });
      if (!targetPath) return;
      const variant = await invoke<string>('download_video_thumbnail', { videoUrl: thumbUrl, targetPath });
      notify(`Saved cover image (${variant})`);
    } catch (err) {
      setThumbErr(typeof err === 'string' ? err : 'Could not save cover image.');
    } finally {
      setThumbBusy(false);
    }
  };

  const checkRatio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inTauri) {
      setRatioErr('Public ratio lookup requires the Desktop App.');
      return;
    }
    setRatioErr(null);
    setRatioData(null);
    setRatioBusy(true);
    try {
      const res = await invoke<DislikeInfo>('fetch_dislike_estimate', { videoUrl: ratioUrl });
      setRatioData(res);
    } catch (err) {
      setRatioErr(typeof err === 'string' ? err : 'Could not check video ratio.');
    } finally {
      setRatioBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {!inTauri && (
        <div className="rounded-lg border border-border bg-secondary/60 px-4 py-2.5 text-foreground">
          These public lookups run through the <strong>Desktop App</strong> (browsers block reading external YouTube helper endpoints). Details are listed on <strong>How It Works</strong>.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Search Ideas */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-foreground" />
              <h2 className="text-sm font-semibold text-foreground">Search Topic Ideas</h2>
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              Type any topic to see what people actually search on YouTube right now — great for clear, clickable titles.
            </p>
          </div>

          <form onSubmit={(e) => void findIdeas(e)} className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Example: planet coaster 2 waterslide"
              className="flex-1 h-9 px-3 rounded-md bg-background border border-input text-foreground"
            />
            <button
              type="submit"
              disabled={ideasBusy || query.trim().length < 2}
              className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              {ideasBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Find Ideas
            </button>
          </form>

          {ideasErr && <div className="text-destructive text-[11px]">{ideasErr}</div>}

          {ideas.length > 0 && (
            <div className="divide-y divide-border rounded-lg border border-border bg-background">
              {ideas.map((idea) => (
                <div key={idea} className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-foreground truncate">{idea}</span>
                  <Tooltip content="Copy suggestion" side="left">
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard.writeText(idea).then(() => notify(`Copied "${idea}"`))}
                      className="h-6 px-2 rounded bg-secondary hover:bg-accent text-[10.5px] text-foreground inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </Tooltip>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Like / Dislike Ratio */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ThumbsUp className="w-4 h-4 text-foreground" />
              <h2 className="text-sm font-semibold text-foreground">Like / Dislike Estimator</h2>
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              Checks a public video&apos;s community-estimated likes and dislikes so you can gauge viewer reaction on any topic.
            </p>
          </div>

          <form onSubmit={(e) => void checkRatio(e)} className="flex gap-2">
            <input
              value={ratioUrl}
              onChange={(e) => setRatioUrl(e.target.value)}
              placeholder="Paste YouTube video or Short link..."
              className="flex-1 h-9 px-3 rounded-md bg-background border border-input text-foreground"
            />
            <button
              type="submit"
              disabled={ratioBusy || !ratioUrl.trim()}
              className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              {ratioBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              Check Ratio
            </button>
          </form>

          {ratioErr && <div className="text-destructive text-[11px]">{ratioErr}</div>}

          {ratioData && (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-border bg-background p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Likes</div>
                <div className="text-lg font-semibold text-foreground font-mono tabular-nums mt-0.5">{ratioData.likes.toLocaleString()}</div>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Est. Dislikes</div>
                <div className="text-lg font-semibold text-foreground font-mono tabular-nums mt-0.5">{ratioData.dislikes.toLocaleString()}</div>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Rating</div>
                <div className="text-lg font-semibold text-foreground font-mono tabular-nums mt-0.5">{ratioData.rating.toFixed(2)}/5</div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Full-Size Cover Image Downloader */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Cover Image Downloader</h2>
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            Paste any public YouTube video or Short link to preview and save its highest-resolution cover image for reference.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            value={thumbUrl}
            onChange={(e) => setThumbUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or /shorts/..."
            className="flex-1 min-w-[240px] h-9 px-3 rounded-md bg-background border border-input text-foreground"
          />
          <button
            type="button"
            disabled={thumbBusy || !thumbId}
            onClick={() => void downloadThumb()}
            className="h-9 px-3.5 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            {thumbBusy ? 'Saving...' : 'Save Cover Image'}
          </button>
        </div>

        {thumbErr && <div className="text-destructive text-[11px]">{thumbErr}</div>}

        {thumbId && (
          <div className="rounded-lg border border-border bg-background p-3 inline-block">
            <img
              src={`https://i.ytimg.com/vi/${thumbId}/hqdefault.jpg`}
              alt="Video cover preview"
              className="rounded max-h-56 w-auto"
            />
          </div>
        )}
      </section>
    </div>
  );
}
