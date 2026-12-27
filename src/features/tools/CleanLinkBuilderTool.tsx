import { useState } from 'react';
import { Copy, Scissors, UserPlus } from 'lucide-react';
import { buildSubscribeLink, cleanYouTubeShareUrl } from '@/lib/toolHelpers';
import { useWorkspace } from '@/app/WorkspaceContext';

export function CleanLinkBuilderTool() {
  const { notify } = useWorkspace();
  const [channelInput, setChannelInput] = useState('@YouTube');
  const [videoInput, setVideoInput] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=abc123&feature=shared');

  const subLink = buildSubscribeLink(channelInput);
  const cleaned = cleanYouTubeShareUrl(videoInput);

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    notify(`Copied ${label}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Subscribe Confirmation Link</h2>
          </div>
          <p className="text-[0.71875rem] text-muted-foreground">
            Adds <code>?sub_confirmation=1</code> so desktop visitors see an instant Subscribe popup.
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Channel @handle, UC... ID, or Channel URL</span>
          <input
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            placeholder="@channelname or https://www.youtube.com/@channelname"
            className="w-full h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>

        <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between gap-2">
          <span className={`font-mono text-[0.6875rem] truncate ${subLink ? 'text-foreground' : 'text-muted-foreground'}`}>
            {subLink ?? 'Enter a valid YouTube @handle, UC ID, or channel URL'}
          </span>
          <button
            type="button"
            disabled={!subLink}
            onClick={() => subLink && void copy(subLink, 'subscribe link')}
            className="h-7 px-2.5 shrink-0 rounded-md bg-secondary hover:bg-accent border border-border text-foreground inline-flex items-center gap-1 cursor-pointer disabled:opacity-35"
          >
            <Copy className="w-3 h-3 text-sky-500" /> Copy
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-sky-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">URL Cleaner &amp; Short Link</h2>
          </div>
          <p className="text-[0.71875rem] text-muted-foreground">
            Strips tracking parameters (<code>si=</code>, <code>feature=</code>, <code>pp=</code>) and creates clean shareable links.
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Messy Video, Short, or Live URL</span>
          <input
            value={videoInput}
            onChange={(e) => setVideoInput(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=...&si=..."
            className="w-full h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>

        <div className="space-y-2">
          <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between gap-2">
            <span className={`font-mono text-[0.6875rem] truncate ${cleaned ? 'text-foreground' : 'text-muted-foreground'}`}>
              {cleaned?.shortUrl ?? 'Paste a valid YouTube video or Short link'}
            </span>
            <button
              type="button"
              disabled={!cleaned}
              onClick={() => cleaned && void copy(cleaned.shortUrl, 'short link')}
              className="h-7 px-2.5 shrink-0 rounded-md bg-secondary hover:bg-accent border border-border text-foreground inline-flex items-center gap-1 cursor-pointer disabled:opacity-35"
            >
              <Copy className="w-3 h-3 text-sky-500" /> Short
            </button>
          </div>
          {cleaned && (
            <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between gap-2">
              <span className="font-mono text-[0.6875rem] truncate text-muted-foreground">{cleaned.cleanWatchUrl}</span>
              <button
                type="button"
                onClick={() => void copy(cleaned.cleanWatchUrl, 'clean watch link')}
                className="h-7 px-2.5 shrink-0 rounded-md bg-secondary hover:bg-accent border border-border text-foreground inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3 text-emerald-500" /> Clean
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
