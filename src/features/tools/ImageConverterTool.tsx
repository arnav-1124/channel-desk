import { useEffect, useRef, useState } from 'react';
import { Archive, ImageDown, RefreshCw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { buildZipBlobFromBlobs } from '@/lib/zipBuilder';
import {
  IMG_FORMAT_OPTIONS,
  IMG_RESIZE_OPTIONS,
  ImageQueueRow,
  type ImageItemSettings,
  type ImgFormat,
  type QueueImage,
} from './ImageQueueRow';

type BatchMode = 'same' | 'custom';

const EXT_BY_FORMAT: Record<ImgFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
};

function convertOneImage(
  file: File,
  format: ImgFormat,
  quality: number,
  maxWidth: number | null,
  bgFill: string,
): Promise<{ blob: Blob; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const srcUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (maxWidth && w > maxWidth) {
          h = Math.max(1, Math.round((h * maxWidth) / w));
          w = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable in this browser.');
        if (format === 'jpeg') {
          ctx.fillStyle = bgFill;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(srcUrl);
            if (!blob) {
              reject(new Error('Could not encode image.'));
              return;
            }
            resolve({ blob, width: w, height: h });
          },
          `image/${format}`,
          format === 'png' ? undefined : quality / 100,
        );
      } catch (err) {
        URL.revokeObjectURL(srcUrl);
        reject(err instanceof Error ? err : new Error('Conversion failed.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(srcUrl);
      reject(new Error('Could not decode this image file.'));
    };
    img.src = srcUrl;
  });
}

export function ImageConverterTool() {
  const { notify } = useWorkspace();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<QueueImage[]>([]);
  const [batchMode, setBatchMode] = useState<BatchMode>('same');
  const [shared, setShared] = useState<ImageItemSettings>({
    format: 'webp',
    quality: 88,
    resizeWidth: 'keep',
    bgFill: '#09090b',
  });
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const tracked = urlsRef.current;
    return () => {
      for (const u of tracked) URL.revokeObjectURL(u);
      tracked.clear();
    };
  }, []);

  const patchShared = (patch: Partial<ImageItemSettings>) => setShared((prev) => ({ ...prev, ...patch }));

  const patchItemSettings = (id: string, patch: Partial<ImageItemSettings>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, settings: { ...it.settings, ...patch } } : it)),
    );
  };

  const handleBatchModeChange = (next: BatchMode) => {
    if (next === 'custom' && batchMode === 'same') {
      setItems((prev) => prev.map((it) => ({ ...it, settings: { ...shared } })));
    }
    setBatchMode(next);
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const next: QueueImage[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|bmp|gif|svg)$/i.test(file.name)) continue;
      next.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        status: 'pending',
        settings: { ...shared },
      });
    }
    if (next.length > 0) setItems((prev) => [...prev, ...next]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.url) {
        URL.revokeObjectURL(target.url);
        urlsRef.current.delete(target.url);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    for (const u of urlsRef.current) URL.revokeObjectURL(u);
    urlsRef.current.clear();
    setItems([]);
  };

  const handleConvertAll = async () => {
    if (items.length === 0 || busy) return;
    setBusy(true);
    let okCount = 0;

    for (const item of items) {
      const cfg = batchMode === 'custom' ? item.settings : shared;
      const maxW = cfg.resizeWidth === 'keep' ? null : Number(cfg.resizeWidth);
      const ext = EXT_BY_FORMAT[cfg.format];
      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, status: 'working', error: undefined } : it)));
      try {
        const res = await convertOneImage(item.file, cfg.format, cfg.quality, maxW, cfg.bgFill);
        const url = URL.createObjectURL(res.blob);
        urlsRef.current.add(url);
        const base = item.file.name.replace(/\.[^./\\]+$/, '').trim() || 'image';
        setItems((prev) =>
          prev.map((it) => {
            if (it.id !== item.id) return it;
            if (it.url) {
              URL.revokeObjectURL(it.url);
              urlsRef.current.delete(it.url);
            }
            return {
              ...it,
              status: 'done',
              blob: res.blob,
              url,
              outName: `${base}.${ext}`,
              outWidth: res.width,
              outHeight: res.height,
            };
          }),
        );
        okCount += 1;
      } catch (e) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, status: 'error', error: e instanceof Error ? e.message : 'Failed' } : it,
          ),
        );
      }
    }
    setBusy(false);
    notify(`Converted ${okCount}/${items.length} image(s)`);
  };

  const downloadOne = (it: QueueImage) => {
    if (!it.url || !it.outName) return;
    const a = document.createElement('a');
    a.href = it.url;
    a.download = it.outName;
    a.click();
  };

  const doneItems = items.filter((i) => i.status === 'done' && i.blob && i.outName);

  const downloadZip = async () => {
    if (doneItems.length === 0) return;
    const zipBlob = await buildZipBlobFromBlobs(doneItems.map((i) => ({ name: i.outName!, blob: i.blob! })));
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = batchMode === 'custom' ? 'converted-images-batch.zip' : `converted-images-${EXT_BY_FORMAT[shared.format]}.zip`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    notify(`Downloaded ${doneItems.length} image(s) as .zip`);
  };

  return (
    <section className="space-y-4 text-xs">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
        className={`rounded-xl border border-dashed p-6 sm:p-7 text-center space-y-2 cursor-pointer transition-colors ${
          dragging ? 'border-foreground bg-accent/60' : 'border-border bg-card hover:border-foreground/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,.png,.jpg,.jpeg,.webp,.bmp,.gif,.svg"
          className="hidden"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <div className="w-10 h-10 shrink-0 rounded-lg bg-secondary border border-border flex items-center justify-center mx-auto">
          {items.length > 0 ? <ImageDown className="w-5 h-5 shrink-0 text-foreground" /> : <Upload className="w-5 h-5 shrink-0 text-muted-foreground" />}
        </div>
        <div className="text-sm font-semibold text-foreground">Drop one or multiple images here</div>
        <div className="text-[0.6875rem] text-muted-foreground">
          PNG, JPG, WebP, GIF, BMP, SVG. Processed in memory only with EXIF removed and no watermarks.
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-semibold text-foreground">Output Settings</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-[0.625rem] font-medium text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3 h-3 shrink-0" /> EXIF Removed
            </span>
          </div>
          <div className="inline-flex rounded-md border border-border bg-background p-0.5 gap-0.5">
            {([['same', 'Same for all'], ['custom', 'Custom per file']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                disabled={busy}
                onClick={() => handleBatchModeChange(id)}
                className={`h-7 px-2.5 rounded-sm text-[0.6875rem] cursor-pointer transition-colors disabled:opacity-40 ${
                  batchMode === id ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {batchMode === 'same' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Output Format</span>
                <Select ariaLabel="Output image format" value={shared.format} onValueChange={(v) => patchShared({ format: v as ImgFormat })} options={IMG_FORMAT_OPTIONS} className="w-full h-9" />
              </label>

              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">Resize Width (optional)</span>
                <Select ariaLabel="Resize width" value={shared.resizeWidth} onValueChange={(v) => patchShared({ resizeWidth: v })} options={IMG_RESIZE_OPTIONS} className="w-full h-9" />
              </label>

              {shared.format !== 'png' ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[0.6875rem]">
                    <span className="text-muted-foreground font-medium">Quality</span>
                    <span className="font-mono text-foreground">{shared.quality}%</span>
                  </div>
                  <div className="h-9 flex items-center">
                    <Slider ariaLabel="Image quality" min={20} max={100} step={2} value={shared.quality} onChange={(v) => patchShared({ quality: v })} />
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="block text-[0.6875rem] font-medium text-muted-foreground">Compression</span>
                  <div className="h-9 px-2.5 rounded-md border border-border bg-secondary/50 flex items-center text-muted-foreground text-[0.6875rem]">
                    Lossless PNG (keeps transparency)
                  </div>
                </div>
              )}
            </div>

            {shared.format === 'jpeg' && (
              <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] text-muted-foreground">
                <span>Background for transparent PNGs:</span>
                {([['#09090b', 'Dark'], ['#ffffff', 'White']] as const).map(([hex, label]) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => patchShared({ bgFill: hex })}
                    className={`h-7 px-2.5 rounded-md border text-xs cursor-pointer ${
                      shared.bgFill === hex ? 'border-foreground bg-accent text-foreground font-medium' : 'border-border bg-background'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-[0.6875rem] text-muted-foreground">
            Adjust format, resize width, quality, and background fill inside each image row below.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button type="button" disabled={busy} onClick={clearAll} className="h-8 px-2.5 rounded-md border border-border bg-background hover:bg-accent text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer disabled:opacity-40">
                <Trash2 className="w-3.5 h-3.5 shrink-0" /> Clear ({items.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {doneItems.length > 1 && (
              <button type="button" onClick={() => void downloadZip()} className="h-9 px-3.5 rounded-md border border-border bg-secondary hover:bg-accent text-foreground font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.985] transition-transform">
                <Archive className="w-3.5 h-3.5 shrink-0 text-muted-foreground" /> Download All (.zip)
              </button>
            )}
            <button
              type="button"
              disabled={items.length === 0 || busy}
              onClick={() => void handleConvertAll()}
              className="h-9 px-4 rounded-md bg-primary text-primary-foreground hover:opacity-90 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 active:scale-[0.985] transition-transform"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} />
              {busy
                ? 'Converting...'
                : batchMode === 'custom'
                  ? `Convert All (${items.length})`
                  : `Convert ${items.length > 1 ? `All (${items.length})` : ''} to ${EXT_BY_FORMAT[shared.format].toUpperCase()}`}
            </button>
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
          {items.map((it) => (
            <ImageQueueRow
              key={it.id}
              item={it}
              busy={busy}
              customMode={batchMode === 'custom'}
              onPatchSettings={(patch) => patchItemSettings(it.id, patch)}
              onDownload={() => downloadOne(it)}
              onRemove={() => removeItem(it.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
