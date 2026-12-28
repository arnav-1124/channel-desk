import { AlertTriangle, CheckCircle2, Cloud, HardDrive } from 'lucide-react';
import type { WorkspaceScan } from '@/lib/schemas';

function detectCloudProvider(rootPath: string): string | null {
  const lower = rootPath.toLowerCase();
  if (lower.includes('my drive') || lower.includes('google drive') || lower.includes('gdrive')) return 'Google Drive';
  if (lower.includes('onedrive')) return 'OneDrive';
  if (lower.includes('dropbox')) return 'Dropbox';
  return null;
}

export function FolderHealthCard({ scan }: { scan: WorkspaceScan }) {
  const cloud = detectCloudProvider(scan.rootPath);
  const ownedItems = scan.items ?? [];
  const watchItems = scan.watchlistItems ?? [];
  const missingMeta = ownedItems.filter((i) => !i.hasMetaJson).length;
  const missingTitle = ownedItems.filter((i) => !i.meta.title.trim()).length;
  const missingThumb = ownedItems.filter((i) => i.kind !== 'post' && !i.assets.some((a) => a.kind === 'thumbnail')).length;
  const warnings = scan.warnings.length;

  const checks: Array<{ label: string; ok: boolean; detail: string }> = [
    {
      label: 'Channels discovered',
      ok: scan.channels.length > 0 || (scan.watchlistChannels?.length ?? 0) > 0,
      detail: `${scan.channels.length} owned · ${scan.watchlistChannels?.length ?? 0} watchlist`,
    },
    {
      label: 'Item metadata files (meta.json)',
      ok: missingMeta === 0,
      detail: missingMeta === 0 ? `All ${ownedItems.length} owned items intact` : `${missingMeta} item(s) missing meta.json`,
    },
    {
      label: 'Titles filled in',
      ok: missingTitle === 0,
      detail: missingTitle === 0 ? 'Every owned item has a title' : `${missingTitle} item(s) still untitled`,
    },
    {
      label: 'Cover images attached',
      ok: missingThumb === 0,
      detail: missingThumb === 0 ? 'All videos/Shorts have thumbnails' : `${missingThumb} video/Short(s) missing cover image`,
    },
    {
      label: 'Scanner warnings',
      ok: warnings === 0,
      detail: warnings === 0 ? 'Zero folder errors' : `${warnings} warning(s) reported`,
    },
  ];

  return (
    <section className="rounded-xl border border-border bg-card p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium text-foreground">
          {cloud ? <Cloud className="w-4 h-4 text-sky-500 shrink-0" /> : <HardDrive className="w-4 h-4 text-emerald-500 shrink-0" />}
          <span>Folder Health Check</span>
        </div>
        <span className="px-2 py-0.5 rounded-md border border-border bg-background text-[0.65625rem] text-muted-foreground">
          {cloud ? `${cloud} detected · keep media Online-only` : 'Local folder'}
          {watchItems.length > 0 ? ` · ${watchItems.length} watchlist items` : ''}
        </span>
      </div>

      <div className="divide-y divide-border">
        {checks.map((c) => (
          <div key={c.label} className="py-2 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-foreground">
              {c.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              )}
              <span>{c.label}</span>
            </span>
            <span className="text-[0.6875rem] text-muted-foreground text-right">{c.detail}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
