import { useRef } from 'react';

/** Zero-dependency shadcn/ui-style dark Slider replacing native `<input type="range">` */
export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  ariaLabel,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
  ariaLabel?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    const snapped = step > 1 ? Math.round((raw - min) / step) * step + min : Math.round(raw);
    onChange(Math.max(min, Math.min(max, snapped)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    updateFromClientX(e.clientX);
    const onMove = (ev: PointerEvent) => updateFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={handlePointerDown}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') onChange(Math.max(min, value - 5));
        else if (e.key === 'ArrowRight') onChange(Math.min(max, value + 5));
      }}
      className="relative h-5 flex items-center select-none touch-none cursor-pointer group focus:outline-none"
    >
      <div className="w-full h-1.5 rounded-full bg-white/[0.12] overflow-hidden">
        <div className="h-full bg-white transition-none" style={{ width: `${pct}%` }} />
      </div>
      <div
        className="absolute w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-white border border-black/40 shadow-[0_2px_8px_rgba(0,0,0,0.6)] group-focus-visible:ring-2 group-focus-visible:ring-white/40"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}
