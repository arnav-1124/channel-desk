import { useEffect, useRef, useState } from 'react';
import { Check, Film, Image as ImageIcon, MessageSquare } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import { formatBytes } from '@/lib/utils';
import type { ChannelMeta, DiscoveredItem, ReviewNote } from '@/lib/schemas';

function parseTimestampSec(ts: string): number {
  const parts = ts.split(':').map((n) => Number(n));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? 0;
}

export function MediaTab({
  rootPath,
  item,
  channel,
}: {
  rootPath: string;
  item: DiscoveredItem;
  channel?: ChannelMeta;
}) {
  const videos = item.assets.filter((a) => a.kind === 'video');
  const thumbs = item.assets.filter((a) => a.kind === 'thumbnail');
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [activeThumbIdx, setActiveThumbIdx] = useState(0);
  const [compareSplit, setCompareSplit] = useState(50);
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let active = true;
    tauriStorageAdapter
      .readReviewNotes(rootPath, item.channelSlug, item.kind, item.slug)
      .then((loaded) => { if (active) setNotes(loaded); })
      .catch(() => { /* Review tab surfaces full error */ });
    return () => { active = false; };
  }, [rootPath, item.channelSlug, item.kind, item.slug]);

  const currentVideo = videos[activeVideoIdx];
  const currentThumb = thumbs[activeThumbIdx];
  const isShort = item.kind === 'short';

  const seekTo = (ts: string) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = parseTimestampSec(ts);
    void videoRef.current.play().catch(() => {});
  };

  return (
    <div className="space-y-6 text-xs">
      <section className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-medium flex items-center gap-1.5 text-foreground">
            <Film className="w-4 h-4 text-sky-500" /> Video Preview ({videos.length})
          </h2>
          {videos.length > 1 && (
            <div className="flex gap-1.5">
              {videos.map((v, idx) => (
                <button
                  key={v.path}
                  type="button"
                  onClick={() => setActiveVideoIdx(idx)}
                  className={`h-6 px-2 rounded-sm border text-[0.65625rem] cursor-pointer ${idx === activeVideoIdx ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
          <div>
            {currentVideo ? (
              <div className="space-y-2">
                <div className={`mx-auto rounded-lg overflow-hidden bg-black/95 border border-border ${isShort ? 'max-w-[290px] aspect-[9/16]' : 'w-full aspect-video'}`}>
                  <video ref={videoRef} key={currentVideo.path} src={tauriStorageAdapter.toMediaUrl(currentVideo.path)} controls className="w-full h-full object-contain" />
                </div>
                <div className="text-[0.6875rem] text-muted-foreground font-mono">
                  {currentVideo.name} · {formatBytes(currentVideo.sizeBytes)}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border p-10 text-center text-muted-foreground">
                Drop an <code>.mp4</code>, <code>.mov</code>, or <code>.webm</code> into this folder — auto-sync picks it up live!
              </div>
            )}
          </div>

          <aside className="rounded-lg border border-border bg-background p-3 space-y-2">
            <div className="text-[0.65625rem] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3 text-amber-500" /> Timestamped Notes ({notes.length})
            </div>
            {notes.length === 0 ? (
              <p className="text-[0.6875rem] text-muted-foreground">Add notes in the Review Notes tab to jump straight to timestamps.</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {notes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => seekTo(n.timestamp)}
                    className="w-full text-left p-2 rounded-md border border-border bg-card hover:bg-accent/50 flex items-start gap-2 cursor-pointer"
                  >
                    <span className="font-mono text-[0.625rem] px-1.5 py-px rounded-sm bg-sky-500/15 text-sky-700 dark:text-sky-300 shrink-0">{n.timestamp}</span>
                    <span className={`text-[0.6875rem] leading-snug flex-1 ${n.resolved ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{n.text}</span>
                    {n.resolved && <Check className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />}
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium flex items-center gap-1.5 text-foreground">
            <ImageIcon className="w-4 h-4 text-rose-500" /> A/B Thumbnail Lab ({thumbs.length})
          </h2>
          {thumbs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {thumbs.map((th, idx) => (
                <button
                  key={th.path}
                  type="button"
                  onClick={() => setActiveThumbIdx(idx)}
                  className={`h-6 px-2.5 rounded-sm border text-[0.65625rem] cursor-pointer ${idx === activeThumbIdx ? 'bg-primary text-primary-foreground border-primary font-medium' : 'border-border text-muted-foreground hover:text-foreground'}`}
                >
                  {String.fromCharCode(65 + idx)}: {th.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {thumbs.length >= 2 ? (
            <div className="space-y-2">
              <div className="relative aspect-video rounded-xl overflow-hidden border border-border bg-secondary select-none">
                <img src={tauriStorageAdapter.toMediaUrl(thumbs[1].path)} alt="Variant B" className="w-full h-full object-cover" />
                <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}>
                  <img src={tauriStorageAdapter.toMediaUrl(thumbs[0].path)} alt="Variant A" className="w-full h-full object-cover" />
                </div>
                <div className="absolute top-0 bottom-0 w-0.5 bg-primary shadow-md" style={{ left: `${compareSplit}%` }} />
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-sm bg-popover/90 text-popover-foreground border border-border text-[0.625rem] font-medium">A</span>
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-sm bg-popover/90 text-popover-foreground border border-border text-[0.625rem] font-medium">B</span>
              </div>
              <Slider value={compareSplit} onChange={setCompareSplit} ariaLabel="Compare Thumbnail A and B" />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border aspect-video flex items-center justify-center text-muted-foreground text-[0.6875rem] px-6 text-center">
              Add a second thumbnail (e.g. <code>thumb_b.png</code>) to unlock the A/B wipe slider.
            </div>
          )}

          {/* Theme-aware YouTube Feed Card Preview */}
          <div className={`mx-auto w-full rounded-xl border border-border bg-background overflow-hidden ${isShort ? 'max-w-[240px]' : 'max-w-md'}`}>
            <div className={`relative bg-secondary flex items-center justify-center ${isShort ? 'aspect-[9/16]' : 'aspect-video'}`}>
              {currentThumb ? (
                <img src={tauriStorageAdapter.toMediaUrl(currentThumb.path)} alt={currentThumb.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-[0.6875rem] text-muted-foreground">No thumbnail found</span>
              )}
              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-sm bg-popover/90 text-popover-foreground border border-border text-[0.625rem] font-mono">
                {isShort ? '0:45' : '03:12'}
              </span>
            </div>
            <div className="p-3 flex gap-2.5">
              {channel?.avatarPath ? (
                <img src={tauriStorageAdapter.toMediaUrl(channel.avatarPath)} alt={channel.name} className="w-8 h-8 rounded-full object-cover shrink-0 border border-border" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-secondary text-foreground shrink-0 flex items-center justify-center text-[0.625rem] font-bold">
                  {(channel?.name ?? item.channelSlug).slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[0.8125rem] font-semibold text-foreground line-clamp-2 leading-snug">{item.meta.title || item.slug}</div>
                <div className="text-[0.6875rem] text-muted-foreground mt-0.5">{channel?.name ?? item.channelSlug} · Feed Preview</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
