import { useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import {
  formatLookupError,
  getLastLookupMeta,
  lookupMonetizationSignal,
  type LookupResultMeta,
  type MonetizationCheckReport,
} from '@/lib/ytLookupClient';
import { formatCacheAge } from '@/lib/ytLookupSafety';

export function MonetizationSignalTool() {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<MonetizationCheckReport | null>(null);
  const [meta, setMeta] = useState<LookupResultMeta | null>(null);

  const check = async (forceRefresh = false) => {
    setError(null);
    if (!forceRefresh) setReport(null);
    setBusy(true);
    try {
      setReport(await lookupMonetizationSignal(input, { forceRefresh }));
      setMeta(getLastLookupMeta('monetize', input));
    } catch (err) {
      setError(formatLookupError(err));
    } finally {
      setBusy(false);
    }
  };

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    await check(false);
  };

  const isConfirmed = report?.verdict.startsWith('Monetized (');
  const isLikelyYes = report?.verdict.startsWith('Likely Monetized');
  const isBelow = report?.verdict.startsWith('Not Monetized');
  const isLikelyNo = report?.verdict.startsWith('Likely Not Monetized');
  const verdictMeaning = report
    ? isConfirmed
      ? 'Join/Memberships or Super Thanks is active. YouTube requires Partner Program approval for these.'
      : isLikelyYes
        ? 'YouTube is serving active ad markers (yt_ad=1 / adPlacements) on this channel’s videos.'
        : isBelow
          ? 'Channels need at least 500 subscribers before YouTube lets them join the Partner Program.'
          : isLikelyNo
            ? 'YouTube returned no active ad markers (yt_ad=1 / adPlacements) or YPP buttons on the checked videos.'
            : report.verdict.startsWith('Mixed')
              ? 'Only 1 checked item showed ads. This can be a copyright-claimed video or Right-to-Monetize ad rather than full YPP.'
              : report.verdict.startsWith('Unclear')
                ? 'Shorts rarely expose public ad markers, so Shorts-only channels cannot be ruled out publicly.'
                : report.verdict.includes('Desktop')
                  ? 'YouTube withheld player data from this cloud IP. Use the Desktop App or Browser Helper for a home-IP check.'
                  : 'Could not load recent videos from YouTube right now. Try again in a moment.'
    : '';

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <form onSubmit={(e) => void run(e)} className="space-y-2">
        <label className="block text-[0.6875rem] font-medium text-muted-foreground">
          YouTube Video URL, Short Link, Channel URL, or @channelname
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            value={input}
            onChange={(e) => { setInput(e.target.value); if (error) setError(null); }}
            placeholder="https://www.youtube.com/@channelname or https://www.youtube.com/watch?v=..."
            className="flex-1 min-w-[260px] h-10 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Check Signal
          </button>
        </div>
      </form>

      {error && <div className="rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-destructive">{error}</div>}

      {report && (
        <div className="space-y-3.5">
          {meta?.fromCache && meta.cachedAt && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-[0.6875rem] text-muted-foreground">
              <span>
                Loaded from 1-hour cache ({formatCacheAge(meta.cachedAt)}, 0 YouTube calls)
                {meta.partial ? '. Basic signal reused from an earlier video lookup.' : '.'}
              </span>
              {meta.partial && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void check(true)}
                  className="inline-flex items-center gap-1 text-foreground font-medium hover:underline cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" /> Run full check
                </button>
              )}
            </div>
          )}

          <div
            className={`rounded-lg border p-4 flex items-start gap-2.5 ${
              isConfirmed || isLikelyYes
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : isBelow || isLikelyNo
                  ? 'border-destructive/30 bg-destructive/10 text-destructive'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
            }`}
          >
            {isConfirmed || isLikelyYes ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />}
            <div className="space-y-1">
              <div className="font-semibold text-sm">{report.verdict}</div>
              <div className="text-[0.6875rem] opacity-90">{verdictMeaning}</div>
              <div className="text-[0.6875rem] opacity-80">
                {report.name}
                {report.subscriberText ? ` · ${report.subscriberText}` : ''}
                {report.targetType === 'channel' ? ` · Checked ${report.videosChecked.length} recent item(s)` : ''}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-background p-3.5 space-y-1.5">
              <div className="font-semibold text-foreground">Strong YPP Clues (Memberships / Super Thanks)</div>
              {report.strongSignals.length === 0 ? (
                <p className="text-muted-foreground">None found publicly (many monetized channels leave Memberships &amp; Super Thanks turned off).</p>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-emerald-700 dark:text-emerald-300">
                  {report.strongSignals.map((s) => <li key={s}>{s}</li>)}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-border bg-background p-3.5 space-y-1.5">
              <div className="font-semibold text-foreground">Weak Ad Clues (Not Proof)</div>
              {report.weakSignals.length === 0 ? (
                <p className="text-muted-foreground">No ad-slot markers included in the public response.</p>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                  {report.weakSignals.map((s) => <li key={s}>{s}</li>)}
                </ul>
              )}
            </div>
          </div>

          {report.videosChecked.length > 0 && (
            <div className="rounded-lg border border-border bg-background overflow-x-auto">
              <table className="w-full text-left text-[0.6875rem]">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground uppercase tracking-wider text-[0.625rem]">
                  <tr>
                    <th className="py-2 px-3">Item Checked</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Join / Super Thanks</th>
                    <th className="py-2 px-3">Ad Markers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {report.videosChecked.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2 px-3 text-foreground truncate max-w-[300px]">{v.title}</td>
                      <td className="py-2 px-3 text-muted-foreground capitalize">{v.kind ?? 'video'}</td>
                      <td className="py-2 px-3">{v.hasSuperThanks ? <span className="text-emerald-600 dark:text-emerald-400 font-medium">Detected</span> : <span className="text-muted-foreground">No</span>}</td>
                      <td className="py-2 px-3">{v.hasAdSlots ? <span className="text-amber-700 dark:text-amber-300">Yes</span> : <span className="text-muted-foreground">No</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-[0.6875rem] text-muted-foreground leading-relaxed">{report.honestWarning}</p>
        </div>
      )}
    </section>
  );
}
