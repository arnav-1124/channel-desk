import { useMemo, useState } from 'react';
import { Check, Copy, Sparkles, Trash2 } from 'lucide-react';
import { Switch } from '@/components/ui/Switch';
import { useWorkspace } from '@/app/WorkspaceContext';

const LIMIT = 500;

export function TagCleanerTool() {
  const { notify } = useWorkspace();
  const [raw, setRaw] = useState('#youtube tips, YouTube Tips, seo tutorial,  video editing , grow channel fast, youtube seo, shorts growth');
  const [stripHashes, setStripHashes] = useState(true);
  const [lowercase, setLowercase] = useState(false);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    const tokens = raw.split(/[,\n\r;]+/);
    const seen = new Set<string>();
    const kept: string[] = [];
    const overflow: string[] = [];
    let dupesRemoved = 0;
    let totalChars = 0;

    for (const token of tokens) {
      let clean = token.trim().replace(/\s+/g, ' ');
      if (stripHashes) clean = clean.replace(/^#+/, '').trim();
      if (!clean) continue;
      if (lowercase) clean = clean.toLowerCase();
      const key = clean.toLowerCase();
      if (seen.has(key)) {
        dupesRemoved += 1;
        continue;
      }
      seen.add(key);

      // YouTube counts characters of comma-separated tags (multi-word tags add quote overhead visually, raw length + comma)
      const added = kept.length === 0 ? clean.length : clean.length + 1;
      if (totalChars + added <= LIMIT) {
        kept.push(clean);
        totalChars += added;
      } else {
        overflow.push(clean);
      }
    }

    return {
      kept,
      overflow,
      dupesRemoved,
      totalChars,
      joined: kept.join(', '),
      pct: Math.min(100, (totalChars / LIMIT) * 100),
    };
  }, [raw, stripHashes, lowercase]);

  const copyTags = async () => {
    if (!result.joined) return;
    await navigator.clipboard.writeText(result.joined);
    setCopied(true);
    notify(`Copied ${result.kept.length} cleaned tags (${result.totalChars}/${LIMIT} chars)`);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Paste Messy Tags or Hashtags</h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
              <Switch checked={stripHashes} onCheckedChange={setStripHashes} ariaLabel="Remove leading # symbols" />
              <span>Strip # symbols</span>
            </label>
            <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
              <Switch checked={lowercase} onCheckedChange={setLowercase} ariaLabel="Convert tags to lowercase" />
              <span>Lowercase</span>
            </label>
            <button
              type="button"
              onClick={() => setRaw('')}
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">Separate tags with commas, semicolons, or new lines</span>
          <textarea
            rows={4}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="youtube seo, video editing, #shorts, youtube tips..."
            className="w-full p-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem]">
            <span className="text-muted-foreground">
              <strong className="text-foreground">{result.kept.length}</strong> tags fit ·{' '}
              <strong className="text-foreground">{result.dupesRemoved}</strong> duplicate(s) removed
              {result.overflow.length > 0 && (
                <span className="text-amber-700 dark:text-amber-300"> · {result.overflow.length} trimmed (over 500 chars)</span>
              )}
            </span>
            <span className="font-mono text-foreground">{result.totalChars} / {LIMIT} chars</span>
          </div>
          <div className="h-2 rounded-full bg-secondary border border-border overflow-hidden">
            <div
              className={`h-full transition-all ${result.totalChars >= 480 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${result.pct}%` }}
            />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-background p-3 flex items-start justify-between gap-3">
          <div className="font-mono text-[0.6875rem] text-foreground break-words flex-1 min-w-0">
            {result.joined || <span className="text-muted-foreground">Cleaned tags will appear here...</span>}
          </div>
          <button
            type="button"
            disabled={!result.joined}
            onClick={() => void copyTags()}
            className="h-8 px-3 shrink-0 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy All'}
          </button>
        </div>

        {result.overflow.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="text-[0.6875rem] font-medium text-amber-700 dark:text-amber-300">
              Trimmed (Did Not Fit Within 500 Chars)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {result.overflow.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[0.6875rem]">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
