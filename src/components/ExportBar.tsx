import { useState } from 'react';
import { Download } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  EXPORT_FORMAT_OPTIONS,
  deliverExportArtifact,
  type ExportArtifact,
  type ExportFormat,
} from '@/lib/exporters';

/** Compact format dropdown + Export button for whole channels or single videos/shorts/posts. */
export function ExportBar({
  label = 'Export',
  buildArtifact,
  notify,
  onError,
}: {
  label?: string;
  buildArtifact: (format: ExportFormat) => Promise<ExportArtifact> | ExportArtifact;
  notify: (msg: string) => void;
  onError?: (msg: string) => void;
}) {
  const [format, setFormat] = useState<ExportFormat>('notion-md');
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    try {
      const artifact = await buildArtifact(format);
      const outcome = await deliverExportArtifact(artifact);
      if (outcome === 'printed') {
        notify('Opened print-ready report — choose "Save as PDF"');
      } else if (outcome === 'downloaded') {
        notify(`Exported ${artifact.fileName}`);
      }
    } catch (e) {
      const msg = typeof e === 'string' ? e : e instanceof Error ? e.message : 'Export failed';
      if (onError) onError(msg);
      else notify(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <Tooltip content="Pick a format (Notion, Sheets, Excel, PDF, Text, or Backup)" side="bottom">
        <div>
          <Select
            compact
            ariaLabel="Choose export format"
            value={format}
            onValueChange={(v) => setFormat(v as ExportFormat)}
            options={EXPORT_FORMAT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
        </div>
      </Tooltip>
      <Tooltip content="Save this export to your computer (or print as PDF)" side="bottom">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleExport()}
          className="h-7 px-3 rounded-md border border-white/[0.14] bg-elevated hover:bg-white/[0.1] text-[11px] font-medium text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Download className="w-3 h-3" />
          {busy ? 'Exporting...' : label}
        </button>
      </Tooltip>
    </div>
  );
}
