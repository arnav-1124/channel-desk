import { useState } from 'react';
import { Copy, Maximize2 } from 'lucide-react';
import { solveAspectDimension } from '@/lib/toolHelpers';
import { useWorkspace } from '@/app/WorkspaceContext';

const PRESETS = [
  { id: '16:9', label: 'Video / Thumbnail (16:9)', rw: 16, rh: 9, w: 1920, h: 1080, tip: 'Standard HD: 1920×1080 · Thumbnail: 1280×720 · 4K: 3840×2160' },
  { id: '9:16', label: 'YouTube Shorts (9:16)', rw: 9, rh: 16, w: 1080, h: 1920, tip: 'Recommended vertical HD upload: 1080×1920' },
  { id: '1:1', label: 'Avatar / Square Post (1:1)', rw: 1, rh: 1, w: 1080, h: 1080, tip: 'Avatar: 800×800 · Community Square: 1080×1080' },
  { id: 'banner', label: 'Channel Banner (16:9 Safe)', rw: 16, rh: 9, w: 2560, h: 1440, tip: 'Keep text & logo inside the center 1546×423 safe area' },
  { id: '4:3', label: 'Classic / Retro (4:3)', rw: 4, rh: 3, w: 1440, h: 1080, tip: 'Useful for older clips or slide decks' },
];

export function AspectRatioTool() {
  const { notify } = useWorkspace();
  const [presetId, setPresetId] = useState('16:9');
  const [width, setWidth] = useState(1920);
  const [height, setHeight] = useState(1080);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const selectPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
    setPresetId(p.id);
    setWidth(p.w);
    setHeight(p.h);
  };

  const onWidth = (val: string) => {
    const num = Number(val.replace(/[^\d]/g, '')) || 0;
    const solved = solveAspectDimension('width', Math.max(1, num), preset.rw, preset.rh);
    setWidth(num);
    setHeight(solved.height);
  };

  const onHeight = (val: string) => {
    const num = Number(val.replace(/[^\d]/g, '')) || 0;
    const solved = solveAspectDimension('height', Math.max(1, num), preset.rw, preset.rh);
    setWidth(solved.width);
    setHeight(num);
  };

  const copySize = async () => {
    await navigator.clipboard.writeText(`${width}x${height}`);
    notify(`Copied ${width}×${height}`);
  };

  return (
    <div className="max-w-3xl space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Maximize2 className="w-4 h-4 text-cyan-500 shrink-0" />
          <h2 className="text-sm font-semibold text-foreground">Calculate Exact YouTube Dimensions</h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.id)}
              className={`h-8 px-3 rounded-md border cursor-pointer transition-colors ${
                presetId === p.id
                  ? 'bg-primary text-primary-foreground border-primary font-medium'
                  : 'bg-background border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Width (px)</span>
            <input
              type="text"
              inputMode="numeric"
              value={String(width)}
              onChange={(e) => onWidth(e.target.value)}
              className="w-full h-10 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[0.6875rem] text-muted-foreground">Height (px)</span>
            <input
              type="text"
              inputMode="numeric"
              value={String(height)}
              onChange={(e) => onHeight(e.target.value)}
              className="w-full h-10 px-3 rounded-md bg-background border border-input font-mono text-foreground focus:outline-none focus:border-ring"
            />
          </label>
          <button
            type="button"
            onClick={() => void copySize()}
            className="h-10 px-4 rounded-md bg-primary text-primary-foreground font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> {width}×{height}
          </button>
        </div>

        <div className="rounded-lg border border-border bg-background p-4 flex flex-col items-center gap-2">
          <div
            className="border border-dashed border-foreground/40 bg-secondary flex items-center justify-center font-mono text-[0.6875rem] text-foreground"
            style={{
              width: preset.rw >= preset.rh ? '220px' : `${Math.round((140 * preset.rw) / preset.rh)}px`,
              height: preset.rh > preset.rw ? '140px' : `${Math.round((220 * preset.rh) / preset.rw)}px`,
            }}
          >
            {preset.rw}:{preset.rh}
          </div>
          <p className="text-[0.6875rem] text-muted-foreground text-center">{preset.tip}</p>
        </div>
      </section>
    </div>
  );
}
