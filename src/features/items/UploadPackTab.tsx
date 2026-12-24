import { useState } from 'react';
import { CheckCircle2, CircleAlert, Copy, FileDown, FolderOpen } from 'lucide-react';
import { ExportBar } from '@/components/ExportBar';
import { buildItemExport } from '@/lib/exporters';
import { buildFullDescription, buildUploadPackText, computeReadiness } from '@/lib/readiness';
import { tauriStorageAdapter } from '@/lib/storageAdapter';
import type { ChannelMeta, DiscoveredItem } from '@/lib/schemas';

export function UploadPackTab({
  rootPath,
  item,
  channel,
  onChanged,
  notify,
}: {
  rootPath: string;
  item: DiscoveredItem;
  channel?: ChannelMeta;
  onChanged: () => Promise<void>;
  notify: (msg: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const checks = computeReadiness(item);
  const passed = checks.filter((c) => c.passed).length;
  const requiredOk = checks.filter((c) => c.required).every((c) => c.passed);
  const packText = buildUploadPackText(item, channel);
  const fullDesc = buildFullDescription(item.meta.description, channel);

  const copyField = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`Copied ${label}`);
    } catch {
      setError(`Could not access clipboard for ${label}.`);
    }
  };

  const handleExportTxt = async () => {
    setError(null);
    try {
      await tauriStorageAdapter.writeItemText(rootPath, item.channelSlug, item.kind, item.slug, 'upload-pack.txt', packText);
      await onChanged();
      notify('Saved upload-pack.txt into item folder');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  };

  const handleOpenFolder = async () => {
    setError(null);
    try {
      await tauriStorageAdapter.revealFolder(item.folderPath);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open folder');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {error && <div className="p-2.5 rounded-md bg-red-500/10 border border-red-500/30 text-red-200">{error}</div>}

      <section className="rounded-xl border border-border-subtle bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-medium text-sm">
              Pre-Upload Readiness — {passed}/{checks.length} Checks
            </h2>
            <p className="text-[11px] text-ink-muted">
              {requiredOk ? 'All required checks passed — ready to upload.' : 'Resolve required items before publishing.'}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void handleOpenFolder()} className="h-8 px-3 rounded-md border border-border-subtle bg-elevated inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/[0.08]">
              <FolderOpen className="w-3.5 h-3.5" /> Open Folder
            </button>
            <button type="button" onClick={() => void handleExportTxt()} className="h-8 px-3 rounded-md border border-border-subtle bg-elevated inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/[0.08]">
              <FileDown className="w-3.5 h-3.5" /> Save upload-pack.txt
            </button>
            <button type="button" onClick={() => void copyField('Full Upload Pack', packText)} className="h-8 px-3.5 rounded-md bg-white text-black font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/90">
              <Copy className="w-3.5 h-3.5" /> Copy Full Pack
            </button>
          </div>
        </div>

        <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
          <div className={`h-full transition-all ${requiredOk ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${Math.round((passed / Math.max(1, checks.length)) * 100)}%` }} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
          <span className="text-[11px] text-ink-secondary">
            Save this {item.kind} (details, checklist, script &amp; notes) for Notion, Google Sheets, Excel, or PDF:
          </span>
          <ExportBar
            label="Export Item"
            notify={notify}
            onError={setError}
            buildArtifact={async (fmt) => {
              let scriptText = '';
              let notes = undefined;
              const scriptAsset = item.assets.find((a) => a.kind === 'script');
              if (scriptAsset) {
                try {
                  scriptText = await tauriStorageAdapter.readItemText(rootPath, item.channelSlug, item.kind, item.slug, scriptAsset.name);
                } catch { /* optional */ }
              }
              try {
                notes = await tauriStorageAdapter.readReviewNotes(rootPath, item.channelSlug, item.kind, item.slug);
              } catch { /* optional */ }
              return buildItemExport(item, channel, fmt, { scriptText, notes });
            }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {checks.map((c) => (
            <div key={c.id} className={`p-2.5 rounded-lg border flex items-center gap-2.5 ${c.passed ? 'bg-emerald-500/5 border-emerald-500/20' : c.required ? 'bg-amber-500/5 border-amber-500/25' : 'bg-canvas border-border-subtle'}`}>
              {c.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <CircleAlert className={`w-4 h-4 shrink-0 ${c.required ? 'text-amber-300' : 'text-ink-muted'}`} />}
              <div className="min-w-0 flex-1">
                <div className="font-medium text-ink-primary">{c.label}{!c.required && <span className="ml-1 text-[10px] text-ink-muted">(optional)</span>}</div>
                <div className="text-[10.5px] text-ink-muted truncate">{c.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border-subtle bg-surface p-4 space-y-2.5">
        <div className="text-xs font-medium text-ink-secondary">One-Click Field Copy</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            ['Title', item.meta.title],
            ['Description', fullDesc],
            ['Tags', item.meta.tags.join(', ')],
            ['Hashtags', item.meta.hashtags.join(' ')],
            ['Pinned Comment', item.meta.pinnedComment],
          ].map(([label, val]) => (
            <button
              key={label}
              type="button"
              onClick={() => void copyField(label, val)}
              className="h-9 px-3 rounded-md border border-border-subtle bg-canvas hover:bg-white/[0.06] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3 h-3 text-ink-muted" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <pre className="p-3.5 rounded-lg bg-canvas border border-border-subtle font-mono text-[11px] text-ink-secondary overflow-x-auto whitespace-pre-wrap">{packText}</pre>
      </section>
    </div>
  );
}
