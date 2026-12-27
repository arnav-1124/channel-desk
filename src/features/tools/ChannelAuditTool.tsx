import { useMemo, useState } from 'react';
import { Check, CheckSquare, Copy, RotateCcw } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

const GROUPS: Array<{ title: string; items: string[] }> = [
  {
    title: 'Branding & First Impression',
    items: [
      'Clean square avatar recognizable at 40×40px',
      'Banner fits safely inside 1546×423 center area',
      'Clear @handle matches channel niche',
      'About description explains who the channel is for in 2 lines',
    ],
  },
  {
    title: 'Thumbnails & Titles',
    items: [
      'Consistent thumbnail visual style across last 10 videos',
      'Main title hook visible inside first 55 characters',
      'Thumbnails readable at small mobile size (3–4 words max)',
      'Zero misleading clickbait that drops retention early',
    ],
  },
  {
    title: 'SEO & Discovery',
    items: [
      'First 2 lines of description include natural search topic',
      'Long-form videos include 00:00+ chapters',
      'Relevant playlist groups built for binge sessions',
      'Pinned comment asks viewers a specific question',
    ],
  },
  {
    title: 'Retention & Policy Hygiene',
    items: [
      'Opening 15 seconds delivers the title promise immediately',
      'Captions / SRT reviewed for spelling accuracy',
      'No copyrighted audio or uncredited clips risking claims',
      'Consistent upload rhythm you can sustain for 6 months',
      'End screens / related Short links point to the next best video',
      'Channel contact email added for sponsors & collabs',
    ],
  },
];

const KEY = 'channeldesk.audit.v1';

export function ChannelAuditTool() {
  const { notify } = useWorkspace();
  const [channelName, setChannelName] = useState('My Channel');
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const p = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(p) ? p.filter((x): x is string => typeof x === 'string') : [];
    } catch { return []; }
  });

  const allItems = useMemo(() => GROUPS.flatMap((g) => g.items), []);
  const score = Math.round((checked.length / allItems.length) * 100);
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';

  const toggle = (item: string) => {
    setChecked((prev) => {
      const next = prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item];
      try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* noop */ }
      return next;
    });
  };

  const reset = () => {
    setChecked([]);
    try { window.localStorage.removeItem(KEY); } catch { /* noop */ }
  };

  const copyMarkdown = async () => {
    const lines = [
      `# YouTube Channel Audit — ${channelName || 'My Channel'}`,
      `Score: **${score}% (${grade})** — ${checked.length}/${allItems.length} complete`,
      '',
      ...GROUPS.flatMap((g) => [
        `## ${g.title}`,
        ...g.items.map((it) => `- [${checked.includes(it) ? 'x' : ' '}] ${it}`),
        '',
      ]),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    notify('Copied Markdown audit report');
  };

  return (
    <div className="max-w-4xl space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-teal-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">18-Point Self-Audit Checklist</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-lg font-bold text-foreground tabular-nums">{score}%</span>
            <span className="px-2 py-0.5 rounded-md border border-border bg-secondary font-bold text-foreground">{grade}</span>
            <button type="button" onClick={reset} className="h-8 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button type="button" onClick={() => void copyMarkdown()} className="h-8 px-3 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <Copy className="w-3.5 h-3.5" /> Copy Report
            </button>
          </div>
        </div>

        <input
          value={channelName}
          onChange={(e) => setChannelName(e.target.value)}
          placeholder="Channel name for report..."
          className="w-full max-w-xs h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="rounded-lg border border-border bg-background p-4 space-y-2.5">
              <h3 className="font-semibold text-foreground">{g.title}</h3>
              <div className="space-y-2">
                {g.items.map((item) => {
                  const done = checked.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      onClick={() => toggle(item)}
                      className="w-full flex items-start gap-2.5 text-left cursor-pointer text-[0.71875rem] group"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-sm border shrink-0 flex items-center justify-center transition-colors ${
                          done
                            ? 'bg-emerald-500 border-emerald-500 text-background'
                            : 'bg-card border-input group-hover:border-foreground/50'
                        }`}
                      >
                        {done && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span className={done ? 'line-through text-muted-foreground' : 'text-foreground'}>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
