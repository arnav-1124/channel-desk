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

export function SeoPolicyTab() {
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
    return scoreSeoMetadata({
      kind: 'video',
      title: customTitle,
      description: customDesc,
      tags,
      hashtags,
    });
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

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
        {/* Deterministic SEO Score Checker */}
        <section className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Local SEO Score Checker</h2>
              <p className="text-[11px] text-ink-muted">Audits title, depth, chapters, tags, hashtags, thumbnail &amp; captions.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold font-mono text-white tabular-nums">{seo.score}</span>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-bold border ${
                  seo.grade === 'A'
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : seo.grade === 'B'
                      ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                      : seo.grade === 'C'
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                        : 'bg-red-500/15 border-red-500/30 text-red-300'
                }`}
              >
                {seo.grade}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] text-ink-secondary">Source</span>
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
              <input
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Video title..."
                className="w-full h-9 px-3 rounded-md bg-canvas border border-white/[0.1] text-white"
              />
              <textarea
                rows={3}
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Description with 00:00 chapters and #hashtags..."
                className="w-full p-3 rounded-md bg-canvas border border-white/[0.1] font-mono text-[11px] text-white"
              />
              <input
                value={customTags}
                onChange={(e) => setCustomTags(e.target.value)}
                placeholder="Tags (comma separated)..."
                className="w-full h-9 px-3 rounded-md bg-canvas border border-white/[0.1] text-white"
              />
            </div>
          )}

          <div className="divide-y divide-white/[0.06]">
            {seo.rows.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-ink-primary">
                  {r.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span>{r.label}</span>
                </span>
                <span className="text-[11px] text-ink-muted text-right">
                  {r.hint} · <span className="font-mono text-white">{r.points}/{r.maxPoints}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Policy Risk Pre-Check */}
        <section className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-300" />
            <h2 className="text-sm font-semibold text-white">Policy Risk Pre-Check (Local)</h2>
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Scans your title, description &amp; tags for common advertiser-unfriendly patterns before upload. This is a <strong className="text-ink-secondary">local hint only</strong>, not official YouTube demonetization status.
          </p>

          {policyHits.length === 0 ? (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-emerald-200 flex items-center gap-2">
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
                      ? 'border-red-500/30 bg-red-500/10 text-red-200'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{h.category}</span>
                    <span className="font-mono text-[10px] px-1.5 py-px rounded bg-black/30">&ldquo;{h.term}&rdquo;</span>
                  </div>
                  <p className="text-[11px] opacity-90">{h.note}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Offline YouTube Studio Report Importer */}
      <section className="rounded-xl border border-white/[0.08] bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">YouTube Studio Report Viewer</h2>
              <p className="text-[11px] text-ink-muted">
                In YouTube Studio, open Analytics → Export and drop the downloaded spreadsheet here to see your real views, watch hours, and earnings privately.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 px-3 rounded-md border border-white/[0.12] bg-elevated hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Choose Report File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadCsvFile(f);
            }}
          />
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) void loadCsvFile(f);
          }}
          className="rounded-lg border border-dashed border-white/[0.14] bg-canvas p-5 text-center text-ink-muted"
        >
          {csvName ? (
            <span className="text-emerald-300 font-medium">Loaded {csvName} ({csvSummary?.rowCount ?? 0} rows)</span>
          ) : (
            <span>Drag &amp; drop a YouTube Studio spreadsheet (.csv) here — it stays private on your computer.</span>
          )}
        </div>

        {csvError && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-200">{csvError}</div>
        )}

        {csvSummary && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <CsvStat label="Rows" value={String(csvSummary.rowCount)} />
              <CsvStat label="Views" value={csvSummary.totalViews.toLocaleString()} />
              <CsvStat label="Watch Hrs" value={csvSummary.totalWatchHours.toFixed(1)} />
              <CsvStat label="Subscribers" value={csvSummary.totalSubscribers.toLocaleString()} />
              <CsvStat label="Revenue" value={csvSummary.totalRevenue !== null ? `$${csvSummary.totalRevenue.toFixed(2)}` : '—'} accent="text-emerald-400" />
              <CsvStat label="Avg RPM" value={csvSummary.avgRpm !== null ? `$${csvSummary.avgRpm.toFixed(2)}` : '—'} />
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-canvas overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-white/[0.06] text-ink-muted uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2 px-3">Top Entry</th>
                    <th className="py-2 px-3 text-right">Views</th>
                    <th className="py-2 px-3 text-right">Watch Hrs</th>
                    <th className="py-2 px-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {csvSummary.topRows.map((r, i) => (
                    <tr key={`${r.label}-${i}`}>
                      <td className="py-2 px-3 text-white truncate max-w-[340px]">{r.label}</td>
                      <td className="py-2 px-3 text-right font-mono text-ink-secondary">{r.views.toLocaleString()}</td>
                      <td className="py-2 px-3 text-right font-mono text-ink-secondary">{r.watchHours.toFixed(1)}</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-300">{r.revenue !== null ? `$${r.revenue.toFixed(2)}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function CsvStat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-canvas px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-ink-muted">{label}</div>
      <div className={`text-base font-semibold font-mono mt-0.5 tabular-nums ${accent ?? 'text-white'}`}>{value}</div>
    </div>
  );
}
