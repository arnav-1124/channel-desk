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
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((value - min) / span) * 100)) : 0;
  const decimals = (String(step).split('.')[1] ?? '').length;

  const snap = (raw: number) => {
    const stepped = Math.round((raw - min) / step) * step + min;
    return Number(Math.max(min, Math.min(max, stepped)).toFixed(decimals));
  };

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(snap(min + ratio * (max - min)));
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
        if (e.key === 'ArrowLeft') onChange(snap(value - step));
        else if (e.key === 'ArrowRight') onChange(snap(value + step));
      }}
      className="relative w-full h-5 flex items-center select-none touch-none cursor-pointer group focus:outline-none"
    >
      <div className="w-full h-1.5 rounded-full bg-secondary border border-border overflow-hidden">
        <div className="h-full bg-primary transition-none" style={{ width: `${pct}%` }} />
      </div>
      <div
        className="absolute w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-primary border border-background shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}
