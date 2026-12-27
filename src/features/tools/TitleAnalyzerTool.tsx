import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Type } from 'lucide-react';
import { analyzeTitle } from '@/lib/toolHelpers';

export function TitleAnalyzerTool() {
  const [title, setTitle] = useState('5 YouTube SEO Mistakes Killing Your Views in 2026 [Honest Test]');
  const result = useMemo(() => analyzeTitle(title), [title]);

  return (
    <div className="max-w-3xl space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-amber-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Draft Video Title</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-foreground">{result.score}</span>
            <span
              className={`px-2 py-0.5 rounded-md font-bold border ${
                result.grade === 'A'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : result.grade === 'B'
                    ? 'bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-300'
                    : result.grade === 'C'
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                      : 'bg-destructive/15 border-destructive/30 text-destructive'
              }`}
            >
              {result.grade}
            </span>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Type your title ({result.charCount} / 100 max chars)</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Example: How I Grew From 0 to 10K Subscribers in 90 Days [Data]"
            className="w-full h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>

        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Mobile Feed Cut-Off Preview (~55 chars)</div>
          <div className="text-sm font-medium text-foreground">{result.mobilePreview || 'Start typing a title above...'}</div>
        </div>

        <div className="divide-y divide-border">
          {result.rows.map((r) => (
            <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-foreground">
                {r.passed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span>{r.label}</span>
              </span>
              <span className="text-[0.6875rem] text-muted-foreground text-right">
                {r.note} · <strong className="font-mono text-foreground">{r.points}/{r.maxPoints}</strong>
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
