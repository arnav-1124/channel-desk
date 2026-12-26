import { useRef, useState } from 'react';
import { Monitor, Smartphone, Upload } from 'lucide-react';

export function FeedMockupTool() {
  const [title, setTitle] = useState('I Tested 5 YouTube Thumbnail Styles for 30 Days — Here Are the Real Numbers');
  const [channel, setChannel] = useState('ChannelDesk Lab');
  const [views, setViews] = useState('142K views');
  const [age, setAge] = useState('2 days ago');
  const [duration, setDuration] = useState('12:48');
  const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop');
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const pickFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setThumbUrl(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const titleLen = title.trim().length;
  const truncationWarning = titleLen > 70;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Video Details</h2>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-500" /> Upload Thumbnail
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); }} />
        </div>

        <label className="block space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[0.6875rem] text-muted-foreground">Video Title</span>
            <span className={`font-mono text-[0.65625rem] ${truncationWarning ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground'}`}>
              {titleLen} chars {truncationWarning ? '(may truncate)' : '(safe)'}
            </span>
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Write your draft video title..."
            className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Channel Name</span>
            <input value={channel} onChange={(e) => setChannel(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Duration Badge</span>
            <input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="10:24" className="w-full h-9 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Views Label</span>
            <input value={views} onChange={(e) => setViews(e.target.value)} placeholder="48K views" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Published Label</span>
            <input value={age} onChange={(e) => setAge(e.target.value)} placeholder="2 days ago" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
          </label>
        </div>

        <p className="text-[0.6875rem] text-muted-foreground leading-relaxed">
          Your thumbnail stays 100% private in your browser. Tip: keep the main hook in the first <strong>55 characters</strong> so mobile viewers never miss it.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Live Feed Preview</h2>
          <div className="inline-flex rounded-md border border-border bg-background p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setMode('desktop')}
              className={`h-7 px-2.5 rounded-sm inline-flex items-center gap-1 cursor-pointer ${mode === 'desktop' ? 'bg-secondary text-foreground font-medium' : 'text-muted-foreground'}`}
            >
              <Monitor className="w-3.5 h-3.5" /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setMode('mobile')}
              className={`h-7 px-2.5 rounded-sm inline-flex items-center gap-1 cursor-pointer ${mode === 'mobile' ? 'bg-secondary text-foreground font-medium' : 'text-muted-foreground'}`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background p-5 flex justify-center">
          <article className={mode === 'desktop' ? 'w-full max-w-[360px] space-y-2.5' : 'w-[290px] space-y-2'}>
            <div className="relative aspect-video rounded-lg border border-border bg-secondary overflow-hidden flex items-center justify-center">
              {thumbUrl ? (
                <img src={thumbUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[0.6875rem] text-muted-foreground">Upload a 16:9 thumbnail to preview</span>
              )}
              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-sm bg-foreground/85 text-background font-mono text-[0.625rem] font-semibold">
                {duration || '0:00'}
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-full bg-secondary border border-border flex items-center justify-center text-foreground font-semibold shrink-0">
                {(channel.trim()[0] ?? 'C').toUpperCase()}
              </div>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-[0.875rem] font-semibold text-foreground leading-snug line-clamp-2">
                  {title || 'Your Video Title Here'}
                </h3>
                <div className="text-[0.71875rem] text-muted-foreground truncate">{channel || 'Channel Name'}</div>
                <div className="text-[0.71875rem] text-muted-foreground">
                  {views || '0 views'} · {age || 'Just now'}
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
