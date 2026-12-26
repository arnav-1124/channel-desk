import { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Upload } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { Switch } from '@/components/ui/Switch';

type PresetId = 'thumb' | 'short' | 'banner' | 'avatar';

const PRESETS: Record<PresetId, { label: string; w: number; h: number }> = {
  thumb: { label: 'Thumbnail (1280×720 · 16:9)', w: 1280, h: 720 },
  short: { label: 'Short Cover (1080×1920 · 9:16)', w: 1080, h: 1920 },
  banner: { label: 'Channel Banner (2560×1440)', w: 2560, h: 1440 },
  avatar: { label: 'Avatar / Logo (800×800)', w: 800, h: 800 },
};

export function SafeZoneTab() {
  const [preset, setPreset] = useState<PresetId>('banner');
  const [zoom, setZoom] = useState(100);
  const [showGuides, setShowGuides] = useState(true);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cfg = PRESETS[preset];

  const loadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setFileName(file.name);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scale = Math.min(1, 880 / cfg.w);
    const cw = Math.round(cfg.w * scale);
    const ch = Math.round(cfg.h * scale);
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0d0d10';
    ctx.fillRect(0, 0, cw, ch);

    if (imgEl) {
      const cover = Math.max(cw / imgEl.naturalWidth, ch / imgEl.naturalHeight) * (zoom / 100);
      const dw = imgEl.naturalWidth * cover;
      const dh = imgEl.naturalHeight * cover;
      ctx.drawImage(imgEl, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Drop or load any PNG/JPG to preview safe zones & export exact dimensions', cw / 2, ch / 2);
    }

    if (showGuides && preset === 'banner') {
      // Real YouTube desktop strip (2560x423) and mobile/all-device safe area (1546x423)
      const deskH = (423 / 1440) * ch;
      const deskY = (ch - deskH) / 2;
      const safeW = (1546 / 2560) * cw;
      const safeX = (cw - safeW) / 2;

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, cw, deskY);
      ctx.fillRect(0, deskY + deskH, cw, ch - (deskY + deskH));

      ctx.strokeStyle = 'rgba(56,189,248,0.85)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0.75, deskY, cw - 1.5, deskH);

      ctx.strokeStyle = 'rgba(52,211,153,0.95)';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(safeX, deskY, safeW, deskH);
      ctx.setLineDash([]);

      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(56,189,248,0.95)';
      ctx.fillText('Desktop (2560×423)', 8, Math.max(14, deskY - 6));
      ctx.fillStyle = 'rgba(52,211,153,0.95)';
      ctx.fillText('All-Device Safe Area (1546×423)', safeX + 6, deskY + 15);
    } else if (showGuides && preset === 'thumb') {
      // Avoid bottom-right duration badge
      ctx.fillStyle = 'rgba(239,68,68,0.28)';
      ctx.strokeStyle = 'rgba(248,113,113,0.9)';
      const bw = cw * 0.14;
      const bh = ch * 0.1;
      ctx.fillRect(cw - bw - cw * 0.02, ch - bh - ch * 0.03, bw, bh);
      ctx.strokeRect(cw - bw - cw * 0.02, ch - bh - ch * 0.03, bw, bh);
      ctx.fillStyle = 'rgba(254,202,202,0.95)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Duration badge', cw - cw * 0.03, ch - ch * 0.07);
    } else if (showGuides && preset === 'avatar') {
      ctx.strokeStyle = 'rgba(52,211,153,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cw / 2, ch / 2, Math.min(cw, ch) * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [imgEl, preset, zoom, showGuides, cfg.w, cfg.h]);

  const exportPng = () => {
    if (!imgEl) return;
    const out = document.createElement('canvas');
    out.width = cfg.w;
    out.height = cfg.h;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0d0d10';
    ctx.fillRect(0, 0, cfg.w, cfg.h);
    const cover = Math.max(cfg.w / imgEl.naturalWidth, cfg.h / imgEl.naturalHeight) * (zoom / 100);
    const dw = imgEl.naturalWidth * cover;
    const dh = imgEl.naturalHeight * cover;
    ctx.drawImage(imgEl, (cfg.w - dw) / 2, (cfg.h - dh) / 2, dw, dh);
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `channeldesk-${preset}-${cfg.w}x${cfg.h}.png`;
    a.click();
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-rose-500" />
          <div>
            <h2 className="text-sm font-semibold text-foreground">Thumbnail &amp; Banner Resizer</h2>
            <p className="text-[0.6875rem] text-muted-foreground">Resize any picture to the exact YouTube size right on your computer, with guides showing what gets cropped on phones and TVs.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 px-3 rounded-md border border-border bg-secondary hover:bg-accent text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-500" /> {fileName ? 'Replace Image' : 'Load Image'}
          </button>
          <button
            type="button"
            disabled={!imgEl}
            onClick={exportPng}
            className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
          >
            <Download className="w-3.5 h-3.5" /> Export PNG
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr_auto] gap-4 items-center">
        <Select
          ariaLabel="Export preset"
          value={preset}
          onValueChange={(v) => setPreset(v as PresetId)}
          options={(Object.keys(PRESETS) as PresetId[]).map((k) => ({ value: k, label: PRESETS[k].label }))}
        />
        <div className="space-y-1">
          <div className="flex justify-between text-[0.6875rem]">
            <span className="text-muted-foreground">Zoom</span>
            <span className="font-mono text-foreground">{zoom}%</span>
          </div>
          <Slider ariaLabel="Image zoom" min={50} max={220} step={2} value={zoom} onChange={setZoom} />
        </div>
        <label className="flex items-center gap-2 text-muted-foreground pt-2 md:pt-0">
          <Switch checked={showGuides} onCheckedChange={setShowGuides} ariaLabel="Show safe zone guides" />
          <span>Safe Guides</span>
        </label>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f && f.type.startsWith('image/')) loadFile(f);
        }}
        className="rounded-lg border border-border bg-background p-3 flex justify-center overflow-auto"
      >
        <canvas ref={canvasRef} className="max-w-full max-h-[460px] rounded-sm border border-border" />
      </div>
    </div>
  );
}
