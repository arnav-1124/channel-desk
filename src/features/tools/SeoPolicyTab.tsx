import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, ShieldAlert, Upload } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Select } from '@/components/ui/Select';
import {
  checkPolicyRisk,
  parseStudioCsv,
  scoreSeoMetadata,
  scoreWorkspaceItem,
  type StudioCsvSummary,
} from '@/lib/tools';

export type SeoPolicyFocus = 'seo' | 'policy' | 'csv' | 'all';

export function SeoPolicyTab({ focus = 'all' }: { focus?: SeoPolicyFocus }) {
  const { scan } = useWorkspace();
  const items = scan?.items ?? [];
  const [selectedKey, setSelectedKey] = useState<string>('custom');
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customTags, setCustomTags] = useState('');
  const [csvSummary, setCsvSummary] = useState<StudioCsvSummary | null>(null);
  const [csvName, setCsvName] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const selectedItem = useMemo(
    () => items.find((i) => `${i.channelSlug}|${i.kind}|${i.slug}` === selectedKey) ?? null,
    [items, selectedKey],
  );

  const seo = useMemo(() => {
    if (selectedItem) return scoreWorkspaceItem(selectedItem);
    const tags = customTags.split(',').map((t) => t.trim()).filter(Boolean);
    const hashtags = (customDesc.match(/#[\p{L}\p{N}_]+/gu) ?? []).slice(0, 10);
    return scoreSeoMetadata({ kind: 'video', title: customTitle, description: customDesc, tags, hashtags });
  }, [selectedItem, customTitle, customDesc, customTags]);

  const policyText = selectedItem
    ? `${selectedItem.meta.title}\n${selectedItem.meta.description}\n${selectedItem.meta.tags.join(' ')}`
    : `${customTitle}\n${customDesc}\n${customTags}`;
  const policyHits = useMemo(() => checkPolicyRisk(policyText), [policyText]);

  const loadCsvFile = async (file: File) => {
    setCsvError(null);
    try {
      const text = await file.text();
      const parsed = parseStudioCsv(text);
      if (!parsed) {
        setCsvError('Could not find Views, Watch time, or Revenue columns. Download an Analytics spreadsheet from YouTube Studio and try again.');
        setCsvSummary(null);
        return;
      }
      setCsvName(file.name);
      setCsvSummary(parsed);
    } catch {
      setCsvError('Could not read that file. Please pick a spreadsheet exported from YouTube Studio.');
    }
  };

  const showAll = focus === 'all';
  const showSeo = showAll || focus === 'seo';
  const showPolicy = showAll || focus === 'policy';
  const showCsv = showAll || focus === 'csv';

  return (
    <div className="space-y-4 text-xs">
      {(showSeo || showPolicy) && (
      <div className={showAll ? 'grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4' : 'max-w-3xl space-y-4'}>
        {showSeo && (
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Local SEO Score Checker</h2>
              <p className="text-[0.6875rem] text-muted-foreground">Audits title, depth, chapters, tags, hashtags, thumbnail &amp; captions.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold font-mono text-foreground tabular-nums">{seo.score}</span>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-bold border ${
                  seo.grade === 'A'
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : seo.grade === 'B'
                      ? 'bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-300'
                      : seo.grade === 'C'
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                        : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
                }`}
              >
                {seo.grade}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[0.6875rem] text-muted-foreground">Source</span>
            <Select
              ariaLabel="Select item to audit"
              value={selectedKey}
              onValueChange={setSelectedKey}
              options={[
                { value: 'custom', label: 'Paste custom title / description / tags' },
                ...items.slice(0, 60).map((it) => ({
                  value: `${it.channelSlug}|${it.kind}|${it.slug}`,
                  label: `[${it.channelSlug}] ${it.meta.title || it.slug}`,
                })),
              ]}
            />
          </div>

          {selectedKey === 'custom' && (
            <div className="space-y-2.5">
              <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Video title..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
              <textarea rows={3} value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} placeholder="Description with 00:00 chapters and #hashtags..." className="w-full p-3 rounded-md bg-background border border-input font-mono text-[0.6875rem] text-foreground focus:outline-none focus:border-ring" />
              <input value={customTags} onChange={(e) => setCustomTags(e.target.value)} placeholder="Tags (comma separated)..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
            </div>
          )}

          <div className="divide-y divide-border">
            {seo.rows.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-foreground">
                  {r.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                  <span>{r.label}</span>
                </span>
                <span className="text-[0.6875rem] text-muted-foreground text-right">
                  {r.hint} · <span className="font-mono text-foreground">{r.points}/{r.maxPoints}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
        )}

        {showPolicy && (
        <section className="rounded-xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-foreground">Policy Risk Pre-Check (Local)</h2>
          </div>
          <p className="text-[0.6875rem] text-muted-foreground leading-relaxed">
            Scans your title, description &amp; tags for common advertiser-unfriendly patterns before upload. This is a <strong className="text-foreground">local hint only</strong>, not official YouTube demonetization status.
          </p>

          {!showSeo && (
            <div className="space-y-2.5 pb-2 border-b border-border">
              <div className="flex flex-col gap-1.5">
                <span className="text-[0.6875rem] text-muted-foreground">Source</span>
                <Select
                  ariaLabel="Select item to check for policy risk"
                  value={selectedKey}
                  onValueChange={setSelectedKey}
                  options={[
                    { value: 'custom', label: 'Paste custom title / description / tags' },
                    ...items.slice(0, 60).map((it) => ({
                      value: `${it.channelSlug}|${it.kind}|${it.slug}`,
                      label: `[${it.channelSlug}] ${it.meta.title || it.slug}`,
                    })),
                  ]}
                />
              </div>
              {selectedKey === 'custom' && (
                <>
                  <label className="block space-y-1">
                    <span className="text-[0.6875rem] text-muted-foreground">Video Title</span>
                    <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Paste your draft video title..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[0.6875rem] text-muted-foreground">Description</span>
                    <textarea rows={3} value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} placeholder="Paste your draft description..." className="w-full p-3 rounded-md bg-background border border-input font-mono text-[0.6875rem] text-foreground focus:outline-none focus:border-ring" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[0.6875rem] text-muted-foreground">Tags (comma separated)</span>
                    <input value={customTags} onChange={(e) => setCustomTags(e.target.value)} placeholder="tag one, tag two, tag three..." className="w-full h-9 px-3 rounded-md bg-background border border-input text-foreground focus:outline-none focus:border-ring" />
                  </label>
                </>
              )}
            </div>
          )}
          {policyHits.length === 0 ? (
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>No flagged terms detected in the current metadata.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {policyHits.map((h) => (
                <div
                  key={`${h.category}-${h.term}`}
                  className={`rounded-lg border p-3 space-y-1 ${
                    h.severity === 'high'
                      ? 'border-destructive/35 bg-destructive/10 text-destructive'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{h.category}</span>
                    <span className="font-mono text-[0.625rem] px-1.5 py-px rounded-sm bg-background/60">&ldquo;{h.term}&rdquo;</span>
                  </div>
                  <p className="text-[0.6875rem] opacity-90">{h.note}</p>
                </div>
              ))}
            </div>
          )}
        </section>
        )}
      </div>
      )}

      {showCsv && (
      <section className={`${showAll ? '' : 'max-w-4xl '}rounded-xl border border-border bg-card p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">YouTube Studio Report Viewer</h2>
              <p className="text-[0.6875rem] text-muted-foreground">
                In YouTube Studio, open Analytics → Export and drop the downloaded spreadsheet here to see your real views, watch hours, and earnings privately.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-500" /> Choose Report File
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadCsvFile(f); }} />
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) void loadCsvFile(f); }}
          className="rounded-lg border border-dashed border-border bg-background p-5 text-center text-muted-foreground"
        >
          {csvName ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Loaded {csvName} ({csvSummary?.rowCount ?? 0} rows)</span>
          ) : (
            <span>Drag &amp; drop a YouTube Studio spreadsheet (.csv) here — it stays private on your computer.</span>
          )}
        </div>

        {csvError && <div className="rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-destructive">{csvError}</div>}

        {csvSummary && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <CsvStat label="Rows" value={String(csvSummary.rowCount)} />
              <CsvStat label="Views" value={csvSummary.totalViews.toLocaleString()} />
              <CsvStat label="Watch Hrs" value={csvSummary.totalWatchHours.toFixed(1)} />
              <CsvStat label="Subscribers" value={csvSummary.totalSubscribers.toLocaleString()} />
              <CsvStat label="Revenue" value={csvSummary.totalRevenue !== null ? `$${csvSummary.totalRevenue.toFixed(2)}` : '—'} accent="text-emerald-600 dark:text-emerald-400" />
              <CsvStat label="Avg RPM" value={csvSummary.avgRpm !== null ? `$${csvSummary.avgRpm.toFixed(2)}` : '—'} />
            </div>

            <div className="rounded-lg border border-border bg-background overflow-x-auto">
              <table className="w-full text-left text-[0.6875rem]">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground uppercase tracking-wider text-[0.625rem]">
                  <tr>
                    <th className="py-2 px-3">Top Entry</th>
                    <th className="py-2 px-3 text-right">Views</th>
                    <th className="py-2 px-3 text-right">Watch Hrs</th>
                    <th className="py-2 px-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {csvSummary.topRows.map((r, i) => (
                    <tr key={`${r.label}-${i}`}>
                      <td className="py-2 px-3 text-foreground truncate max-w-[340px]">{r.label}</td>
                      <td className="py-2 px-3 text-right font-mono text-muted-foreground">{r.views.toLocaleString()}</td>
                      <td className="py-2 px-3 text-right font-mono text-muted-foreground">{r.watchHours.toFixed(1)}</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">{r.revenue !== null ? `$${r.revenue.toFixed(2)}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
      )}
    </div>
  );
}

function CsvStat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2">
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-base font-semibold font-mono mt-0.5 tabular-nums ${accent ?? 'text-foreground'}`}>{value}</div>
    </div>
  );
}
