import { useEffect, useState } from 'react';
import { tauriStorageAdapter } from '@/lib/storageAdapter';

interface CropInsets {
  leftPct: number;
  rightPct: number;
}

/**
 * Inspects left/right edges of a loaded banner on an offscreen canvas to detect
 * uniform baked-in solid margins (e.g. white pillarboxes YouTube injects into
 * some 2048x339 banner exports). Never modifies the file on disk and fails
 * silently to `{ leftPct: 0, rightPct: 0 }` if the image cannot be read.
 */
function detectBakedSideMargins(img: HTMLImageElement): CropInsets {
  try {
    const w = Math.min(256, img.naturalWidth);
    const h = Math.max(16, Math.round((img.naturalHeight / img.naturalWidth) * w));
    if (!w || !h) return { leftPct: 0, rightPct: 0 };

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { leftPct: 0, rightPct: 0 };

    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    const isUniformColumn = (x: number, refR: number, refG: number, refB: number) => {
      for (let y = 0; y < h; y += 2) {
        const i = (y * w + x) * 4;
        if (
          Math.abs(data[i] - refR) > 14 ||
          Math.abs(data[i + 1] - refG) > 14 ||
          Math.abs(data[i + 2] - refB) > 14
        ) {
          return false;
        }
      }
      return true;
    };

    const maxTrim = Math.floor(w * 0.28);

    const l0 = 0;
    const lr = data[l0];
    const lg = data[l0 + 1];
    const lb = data[l0 + 2];
    let leftCols = 0;
    while (leftCols < maxTrim && isUniformColumn(leftCols, lr, lg, lb)) {
      leftCols += 1;
    }

    const r0 = (w - 1) * 4;
    const rr = data[r0];
    const rg = data[r0 + 1];
    const rb = data[r0 + 2];
    let rightCols = 0;
    while (rightCols < maxTrim && isUniformColumn(w - 1 - rightCols, rr, rg, rb)) {
      rightCols += 1;
    }

    // Only trim when there is an unmistakable baked-in pillarbox (>= 4% on a side)
    const leftPct = leftCols / w >= 0.04 ? (leftCols / w) * 100 : 0;
    const rightPct = rightCols / w >= 0.04 ? (rightCols / w) * 100 : 0;
    if (leftPct + rightPct >= 55) return { leftPct: 0, rightPct: 0 };
    return { leftPct, rightPct };
  } catch {
    return { leftPct: 0, rightPct: 0 };
  }
}

export function ChannelBanner({ bannerPath, name }: { bannerPath?: string | null; name: string }) {
  const [crop, setCrop] = useState<CropInsets>({ leftPct: 0, rightPct: 0 });
  const src = bannerPath ? tauriStorageAdapter.toMediaUrl(bannerPath) : null;
  const hasCrop = crop.leftPct > 0 || crop.rightPct > 0;
  const visibleWidthPct = 100 - crop.leftPct - crop.rightPct;

  useEffect(() => {
    setCrop({ leftPct: 0, rightPct: 0 });
  }, [src]);

  // If baked-in solid margins exist, clip them cleanly without mutating the file on disk
  const clipStyle = hasCrop
    ? { clipPath: `inset(0 ${crop.rightPct}% 0 ${crop.leftPct}%)` }
    : undefined;

  return (
    <div className="w-full h-40 bg-[#0d0d10] relative overflow-hidden border-b border-white/[0.06]">
      {src && (
        <>
          {/* Soft ambient blurred backdrop fills side areas seamlessly when margins are trimmed */}
          <img
            src={src}
            alt=""
            aria-hidden="true"
            style={
              hasCrop
                ? { width: `${(100 / visibleWidthPct) * 100}%`, marginLeft: `-${(crop.leftPct / visibleWidthPct) * 100}%` }
                : { width: '100%' }
            }
            className="absolute inset-0 h-full max-w-none object-cover blur-2xl opacity-75 scale-110 pointer-events-none"
          />
          <img
            key={src}
            src={src}
            alt={`${name} banner`}
            onLoad={(e) => setCrop(detectBakedSideMargins(e.currentTarget))}
            style={clipStyle}
            className="relative z-10 w-full h-full object-cover object-center"
          />
        </>
      )}
    </div>
  );
}
