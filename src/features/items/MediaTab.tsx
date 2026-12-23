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
      {/* Side-by-side Video + Click-to-Seek Review Notes */}
      <section className="rounded-xl border border-white/[0.08] bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-medium flex items-center gap-1.5 text-ink-primary">
            <Film className="w-4 h-4 text-sky-300" /> Video Preview ({videos.length})
          </h2>
          {videos.length > 1 && (
            <div className="flex gap-1.5">
              {videos.map((v, idx) => (
                <button
                  key={v.path}
                  type="button"
                  onClick={() => setActiveVideoIdx(idx)}
                  className={`h-6 px-2 rounded border text-[10.5px] cursor-pointer ${idx === activeVideoIdx ? 'bg-white text-black border-white' : 'border-white/[0.1] text-ink-secondary'}`}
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
                <div className={`mx-auto rounded-lg overflow-hidden bg-black border border-white/[0.08] ${isShort ? 'max-w-[290px] aspect-[9/16]' : 'w-full aspect-video'}`}>
                  <video ref={videoRef} key={currentVideo.path} src={tauriStorageAdapter.toMediaUrl(currentVideo.path)} controls className="w-full h-full object-contain" />
                </div>
                <div className="text-[11px] text-ink-muted font-mono">
                  {currentVideo.name} · {formatBytes(currentVideo.sizeBytes)}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-white/[0.1] p-10 text-center text-ink-muted">
                Drop an <code>.mp4</code>, <code>.mov</code>, or <code>.webm</code> into this folder — auto-sync picks it up live!
              </div>
            )}
          </div>

          <aside className="rounded-lg border border-white/[0.08] bg-canvas p-3 space-y-2">
            <div className="text-[10.5px] uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3" /> Timestamped Notes ({notes.length})
            </div>
            {notes.length === 0 ? (
              <p className="text-[11px] text-ink-muted">Add notes in the Review Notes tab to jump straight to timestamps.</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {notes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => seekTo(n.timestamp)}
                    className="w-full text-left p-2 rounded-md border border-white/[0.06] bg-surface hover:border-white/20 flex items-start gap-2 cursor-pointer"
                  >
                    <span className="font-mono text-[10px] px-1.5 py-px rounded bg-sky-500/15 text-sky-300 shrink-0">{n.timestamp}</span>
                    <span className={`text-[11px] leading-snug flex-1 ${n.resolved ? 'line-through text-ink-muted' : 'text-ink-primary'}`}>{n.text}</span>
                    {n.resolved && <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />}
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* A/B Thumbnail Compare Slider + Feed Mockup */}
      <section className="rounded-xl border border-white/[0.08] bg-surface p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium flex items-center gap-1.5 text-ink-primary">
            <ImageIcon className="w-4 h-4 text-amber-300" /> A/B Thumbnail Lab ({thumbs.length})
          </h2>
          {thumbs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {thumbs.map((th, idx) => (
                <button
                  key={th.path}
                  type="button"
                  onClick={() => setActiveThumbIdx(idx)}
                  className={`h-6 px-2.5 rounded border text-[10.5px] cursor-pointer ${idx === activeThumbIdx ? 'bg-white text-black border-white font-medium' : 'border-white/[0.1] text-ink-secondary'}`}
                >
                  {String.fromCharCode(65 + idx)}: {th.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Interactive A/B wipe slider when ≥ 2 thumbnails exist */}
          {thumbs.length >= 2 ? (
            <div className="space-y-2">
              <div className="relative aspect-video rounded-xl overflow-hidden border border-white/[0.1] bg-black select-none">
                <img src={tauriStorageAdapter.toMediaUrl(thumbs[1].path)} alt="Variant B" className="w-full h-full object-cover" />
                <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}>
                  <img src={tauriStorageAdapter.toMediaUrl(thumbs[0].path)} alt="Variant A" className="w-full h-full object-cover" />
                </div>
                <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" style={{ left: `${compareSplit}%` }} />
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium">A</span>
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium">B</span>
              </div>
              <Slider
                value={compareSplit}
                onChange={setCompareSplit}
                ariaLabel="Compare Thumbnail A and B"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/[0.1] aspect-video flex items-center justify-center text-ink-muted text-[11px] px-6 text-center">
              Add a second thumbnail (e.g. <code>thumb_b.png</code>) to unlock the A/B wipe slider.
            </div>
          )}

          {/* Realistic Dark YouTube Feed Card */}
          <div className={`mx-auto w-full rounded-xl border border-white/[0.1] bg-[#0f0f0f] overflow-hidden ${isShort ? 'max-w-[240px]' : 'max-w-md'}`}>
            <div className={`relative bg-[#1a1a1d] flex items-center justify-center ${isShort ? 'aspect-[9/16]' : 'aspect-video'}`}>
              {currentThumb ? (
                <img src={tauriStorageAdapter.toMediaUrl(currentThumb.path)} alt={currentThumb.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-[11px] text-ink-muted">No thumbnail found</span>
              )}
              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white">
                {isShort ? '0:45' : '03:12'}
              </span>
            </div>
            <div className="p-3 flex gap-2.5">
              {channel?.avatarPath ? (
                <img src={tauriStorageAdapter.toMediaUrl(channel.avatarPath)} alt={channel.name} className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-white/15 shrink-0 flex items-center justify-center text-[10px] font-bold">
                  {(channel?.name ?? item.channelSlug).slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-white line-clamp-2 leading-snug">{item.meta.title || item.slug}</div>
                <div className="text-[11px] text-ink-muted mt-0.5">{channel?.name ?? item.channelSlug} · Feed Preview</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
