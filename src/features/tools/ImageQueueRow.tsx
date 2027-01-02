import { CheckCircle2, Download, ImageDown, Loader2, Trash2 } from 'lucide-react';
import { Select, type SelectOption } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { formatBytes } from '@/lib/audioConverter';

export type ImgFormat = 'png' | 'jpeg' | 'webp';

export interface ImageItemSettings {
  format: ImgFormat;
  quality: number;
  resizeWidth: string;
  bgFill: string;
}

export interface QueueImage {
  id: string;
  file: File;
  status: 'pending' | 'working' | 'done' | 'error';
  settings: ImageItemSettings;
  blob?: Blob;
  url?: string;
  outName?: string;
  outWidth?: number;
  outHeight?: number;
  error?: string;
}

export const IMG_FORMAT_OPTIONS: SelectOption[] = [
  { value: 'webp', label: 'WebP (Small and crisp)' },
  { value: 'png', label: 'PNG (Lossless, transparency)' },
  { value: 'jpeg', label: 'JPG (Smallest photos)' },
];

export const IMG_RESIZE_OPTIONS: SelectOption[] = [
  { value: 'keep', label: 'Keep original size' },
  { value: '1280', label: '1280px wide (YouTube Thumbnail)' },
  { value: '1080', label: '1080px wide (Shorts / Social)' },
  { value: '1920', label: '1920px wide (Full HD)' },
  { value: '800', label: '800px wide (Avatar / Profile)' },
  { value: '2560', label: '2560px wide (Channel Banner)' },
];

export function ImageQueueRow({
  item,
  busy,
  customMode,
  onPatchSettings,
  onDownload,
  onRemove,
}: {
  item: QueueImage;
  busy: boolean;
  customMode: boolean;
  onPatchSettings: (patch: Partial<ImageItemSettings>) => void;
  onDownload: () => void;
  onRemove: () => void;
}) {
  const s = item.settings;
  const diffPct =
    item.blob && item.file.size > 0
      ? Math.round(((item.blob.size - item.file.size) / item.file.size) * 100)
      : null;

  return (
    <div className="px-4 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {item.url ? (
            <img src={item.url} alt={item.outName ?? item.file.name} className="w-10 h-10 shrink-0 rounded-md object-cover border border-border bg-background" />
          ) : (
            <div className="w-10 h-10 shrink-0 rounded-md border border-border bg-secondary flex items-center justify-center">
              <ImageDown className="w-4 h-4 shrink-0 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-medium text-foreground truncate">{item.outName ?? item.file.name}</div>
            <div className="text-[0.65625rem] font-mono text-muted-foreground">
              {formatBytes(item.file.size)}
              {item.blob && (
                <>
                  {' -> '}
                  <strong className="text-foreground">{formatBytes(item.blob.size)}</strong>
                  {diffPct !== null && ` (${diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`})`}
                  {item.outWidth && item.outHeight && ` · ${item.outWidth}×${item.outHeight}`}
                </>
              )}
              {item.error && <span className="text-destructive ml-1">{item.error}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {item.status === 'working' && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
          {item.status === 'done' && (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <button
                type="button"
                onClick={onDownload}
                className="h-7 px-2.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-medium inline-flex items-center gap-1 cursor-pointer active:scale-[0.985] transition-transform"
              >
                <Download className="w-3 h-3 shrink-0" /> Save
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onRemove}
            aria-label={`Remove ${item.file.name}`}
            className="w-7 h-7 shrink-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-accent flex items-center justify-center cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {customMode && (
        <div className="rounded-lg border border-border bg-background/70 p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Format</span>
              <Select
                ariaLabel={`Format for ${item.file.name}`}
                value={s.format}
                onValueChange={(v) => onPatchSettings({ format: v as ImgFormat })}
                options={IMG_FORMAT_OPTIONS}
                className="w-full h-8"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[0.625rem] text-muted-foreground">Resize Width</span>
              <Select
                ariaLabel={`Resize width for ${item.file.name}`}
                value={s.resizeWidth}
                onValueChange={(v) => onPatchSettings({ resizeWidth: v })}
                options={IMG_RESIZE_OPTIONS}
                className="w-full h-8"
              />
            </label>
            {s.format !== 'png' ? (
              <div className="space-y-1">
                <div className="flex justify-between text-[0.625rem]">
                  <span className="text-muted-foreground">Quality</span>
                  <span className="font-mono text-foreground">{s.quality}%</span>
                </div>
                <div className="h-8 flex items-center">
                  <Slider
                    ariaLabel={`Quality for ${item.file.name}`}
                    min={20}
                    max={100}
                    step={2}
                    value={s.quality}
                    onChange={(v) => onPatchSettings({ quality: v })}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <span className="block text-[0.625rem] text-muted-foreground">Compression</span>
                <div className="h-8 px-2 rounded-md border border-border bg-secondary/50 flex items-center text-[0.65625rem] text-muted-foreground">
                  Lossless PNG
                </div>
              </div>
            )}
          </div>
          {s.format === 'jpeg' && (
            <div className="flex flex-wrap items-center gap-2 text-[0.65625rem] text-muted-foreground">
              <span>Transparent background fill:</span>
              {([['#09090b', 'Dark'], ['#ffffff', 'White']] as const).map(([hex, label]) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onPatchSettings({ bgFill: hex })}
                  className={`h-6 px-2 rounded-md border cursor-pointer ${
                    s.bgFill === hex ? 'border-foreground bg-accent text-foreground font-medium' : 'border-border bg-background'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
