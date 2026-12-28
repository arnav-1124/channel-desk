import { useRef, useState } from 'react';
import { ArrowLeftRight, Columns2, Monitor, Smartphone, Upload } from 'lucide-react';

export function ThumbnailCompareTool() {
  const [thumbA, setThumbA] = useState<string | null>(null);
  const [thumbB, setThumbB] = useState<string | null>(null);
  const [titleA, setTitleA] = useState('Version A — Bold Text & Clean Subject');
  const [titleB, setTitleB] = useState('Version B — Curiosity Angle Without Clutter');
  const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop');
  const refA = useRef<HTMLInputElement | null>(null);
  const refB = useRef<HTMLInputElement | null>(null);

  const load = (file: File, setter: (v: string | null) => void) => {
    const reader = new FileReader();
    reader.onload = () => setter(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const swap = () => {
    setThumbA(thumbB);
    setThumbB(thumbA);
    setTitleA(titleB);
    setTitleB(titleA);
  };

  const cards = [
    { key: 'A', label: 'Option A', thumb: thumbA, setThumb: setThumbA, title: titleA, setTitle: setTitleA, ref: refA },
    { key: 'B', label: 'Option B', thumb: thumbB, setThumb: setThumbB, title: titleB, setTitle: setTitleB, ref: refB },
  ];

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <Columns2 className="w-4 h-4 text-rose-500 shrink-0" />
          <span>Side-by-Side Comparison</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={swap}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-sky-500" /> Swap A / B
          </button>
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => (
          <section key={c.key} className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{c.label}</span>
              <button
                type="button"
                onClick={() => c.ref.current?.click()}
                className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3 h-3 text-sky-500" /> {c.thumb ? 'Replace' : 'Upload'}
              </button>
              <input
                ref={c.ref}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) load(f, c.setThumb);
                }}
              />
            </div>

            <div className="rounded-lg border border-border bg-background p-4 flex justify-center">
              <article className={mode === 'desktop' ? 'w-full max-w-[360px] space-y-2' : 'w-[250px] space-y-1.5'}>
                <div className="relative aspect-video rounded-md border border-border bg-secondary overflow-hidden flex items-center justify-center">
                  {c.thumb ? (
                    <img src={c.thumb} alt={`${c.label} preview`} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[0.6875rem] text-muted-foreground">Upload {c.label} (16:9)</span>
                  )}
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-sm bg-foreground/85 text-background font-mono text-[0.625rem] font-semibold">
                    10:24
                  </span>
                </div>
                <div className="space-y-0.5">
                  <div className={`font-semibold text-foreground leading-snug line-clamp-2 ${mode === 'mobile' ? 'text-[0.75rem]' : 'text-[0.875rem]'}`}>
                    {c.title || 'Untitled Video'}
                  </div>
                  <div className="text-[0.6875rem] text-muted-foreground">Channel Name · 42K views · 1 day ago</div>
                </div>
              </article>
            </div>

            <label className="block space-y-1">
              <span className="text-[0.6875rem] text-muted-foreground">Draft Title ({c.title.length} chars)</span>
              <input
                value={c.title}
                onChange={(e) => c.setTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
              />
            </label>
          </section>
        ))}
      </div>
    </div>
  );
}
