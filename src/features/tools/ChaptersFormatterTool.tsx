import { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, ListOrdered } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';

interface ParsedChapter {
  seconds: number;
  label: string;
  formattedTime: string;
}

function parseTimestamp(token: string): number | null {
  const parts = token.split(':').map((p) => p.trim());
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  if (parts.length === 2) return nums[0] * 60 + nums[1];
  return nums[0] * 3600 + nums[1] * 60 + nums[2];
}

function formatTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const SAMPLE = `0:00 Intro
2:15 Gear setup
0:45 Why this matters
4:10 Step by step demo
7:30 Common mistakes
10:05 Final verdict`;

export function ChaptersFormatterTool() {
  const { notify } = useWorkspace();
  const [raw, setRaw] = useState(SAMPLE);
  const [copied, setCopied] = useState(false);

  const analysis = useMemo(() => {
    const chapters: ParsedChapter[] = [];
    const skipped: string[] = [];

    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const m = trimmed.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—:|]?\s*(.*)$/);
      if (!m) {
        skipped.push(trimmed);
        continue;
      }
      const sec = parseTimestamp(m[1]);
      if (sec === null) {
        skipped.push(trimmed);
        continue;
      }
      chapters.push({ seconds: sec, label: m[2].trim() || 'Untitled section', formattedTime: formatTime(sec) });
    }

    chapters.sort((a, b) => a.seconds - b.seconds);
    const deduped: ParsedChapter[] = [];
    for (const ch of chapters) {
      if (deduped.length === 0 || deduped[deduped.length - 1].seconds !== ch.seconds) {
        deduped.push(ch);
      }
    }

    const issues: string[] = [];
    if (deduped.length < 3) issues.push('YouTube requires at least 3 chapters for chapter markers to appear.');
    if (deduped.length > 0 && deduped[0].seconds !== 0) {
      issues.push(`First chapter must start at 00:00 (currently starts at ${deduped[0].formattedTime}).`);
    }
    for (let i = 1; i < deduped.length; i += 1) {
      const gap = deduped[i].seconds - deduped[i - 1].seconds;
      if (gap < 10) {
        issues.push(`Gap between "${deduped[i - 1].label}" and "${deduped[i].label}" is only ${gap}s (YouTube needs 10s minimum).`);
      }
    }

    const output = deduped.map((c) => `${c.formattedTime} ${c.label}`).join('\n');
    return { chapters: deduped, skipped, issues, output };
  }, [raw]);

  const copyOutput = async () => {
    if (!analysis.output) return;
    await navigator.clipboard.writeText(analysis.output);
    setCopied(true);
    notify('Copied formatted chapters');
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-sky-500 shrink-0" />
            <h2 className="text-sm font-semibold text-foreground">Paste Rough Timestamps</h2>
          </div>
          <button
            type="button"
            onClick={() => setRaw('')}
            className="text-[0.6875rem] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Clear
          </button>
        </div>
        <label className="block space-y-1.5">
          <span className="text-[0.6875rem] text-muted-foreground">One chapter per line (e.g. 0:00 Intro or 01:25:10 Summary)</span>
          <textarea
            rows={10}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={'0:00 Intro\n1:15 Main topic\n3:40 Final thoughts'}
            className="w-full p-3 rounded-md bg-background border border-input font-mono text-xs text-foreground focus:outline-none focus:border-ring leading-relaxed"
          />
        </label>
        {analysis.skipped.length > 0 && (
          <p className="text-[0.6875rem] text-amber-700 dark:text-amber-300">
            Skipped {analysis.skipped.length} line(s) without a valid leading timestamp.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Sorted Output ({analysis.chapters.length} chapters)
          </h2>
          <button
            type="button"
            disabled={!analysis.output}
            onClick={() => void copyOutput()}
            className="h-8 px-3 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Chapters'}
          </button>
        </div>

        {analysis.issues.length === 0 && analysis.chapters.length >= 3 ? (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Ready for YouTube — starts at 00:00, 3+ chapters, and 10s+ spacing.</span>
          </div>
        ) : (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1 text-amber-800 dark:text-amber-300">
            {analysis.issues.map((issue) => (
              <div key={issue} className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{issue}</span>
              </div>
            ))}
          </div>
        )}

        <pre className="flex-1 min-h-[180px] rounded-md border border-border bg-background p-3 font-mono text-xs text-foreground whitespace-pre-wrap overflow-auto">
          {analysis.output || 'Paste timestamps on the left to generate clean sorted chapters.'}
        </pre>
      </section>
    </div>
  );
}
