import { useState } from 'react';
import { Copy, Smartphone } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

const TEMPLATES = [
  'Nobody talks about this {topic} trick... #shorts',
  'Stop making this {topic} mistake! #shorts',
  'I tried {topic} for 7 days — here’s what happened #shorts',
  '3-second {topic} fix you need today #shorts',
];

export function ShortsCaptionTool() {
  const { notify } = useWorkspace();
  const [topic, setTopic] = useState('YouTube editing');
  const [title, setTitle] = useState('Stop making this YouTube editing mistake! #shorts');
  const [caption, setCaption] = useState('Quick tip to boost retention right in the first 3 seconds.');
  const [tagsRaw, setTagsRaw] = useState('#shorts, #youtube, #editingtips');

  const hashtags = tagsRaw
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith('#') ? t : `#${t}`));
  const uniqueTags = Array.from(new Set(hashtags));
  const fullPack = `${caption.trim()}\n\n${uniqueTags.join(' ')}`.trim();

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    notify(`Copied ${label}`);
  };

  return (
    <div className="max-w-3xl space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-fuchsia-500 shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">Build Shorts Title, Caption &amp; Hashtags</h2>
        </div>

        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Your Topic (fills templates below)</span>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Example: cooking pasta" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>

        <div className="flex flex-wrap gap-1.5">
          {TEMPLATES.map((tpl) => {
            const filled = tpl.replace('{topic}', topic.trim() || 'this');
            return (
              <button
                key={tpl}
                type="button"
                onClick={() => setTitle(filled)}
                className="px-2.5 py-1 rounded-md border border-border bg-secondary hover:bg-accent text-[0.6875rem] text-foreground cursor-pointer"
              >
                {filled}
              </button>
            );
          })}
        </div>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[0.6875rem]">
            <span className="text-muted-foreground">Short Title</span>
            <span className={`font-mono ${title.length > 100 ? 'text-destructive' : 'text-muted-foreground'}`}>{title.length} / 100 chars</span>
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>

        <label className="block space-y-1">
          <span className="text-[0.6875rem] text-muted-foreground">Short Description Line</span>
          <textarea rows={2} value={caption} onChange={(e) => setCaption(e.target.value)} className="w-full p-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[0.6875rem]">
            <span className="text-muted-foreground">Hashtags (3–5 recommended)</span>
            <span className={`font-mono ${uniqueTags.length > 5 ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground'}`}>
              {uniqueTags.length} tag(s)
            </span>
          </div>
          <input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} placeholder="#shorts #niche #topic" className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
        </label>

        <div className="rounded-lg border border-border bg-background p-3 space-y-2">
          <pre className="font-mono text-[0.6875rem] text-foreground whitespace-pre-wrap">{fullPack}</pre>
          <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
            <button type="button" onClick={() => void copy(title, 'Short title')} className="h-8 px-3 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <Copy className="w-3.5 h-3.5" /> Copy Title
            </button>
            <button type="button" onClick={() => void copy(fullPack, 'caption & hashtags')} className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <Copy className="w-3.5 h-3.5 text-sky-500" /> Copy Description
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
