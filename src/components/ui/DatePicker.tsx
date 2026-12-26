import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIso(val: string | null): Date | null {
  if (!val || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return null;
  const d = new Date(`${val}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatDisplay(val: string | null): string {
  const d = parseIso(val);
  if (!d) return 'Pick a date';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Zero-dependency shadcn/ui-style dark DatePicker popover replacing native `<input type="date">` */
export function DatePicker({
  value,
  onChange,
  ariaLabel = 'Pick date',
  placeholder = 'Pick a date',
}: {
  value: string | null;
  onChange: (next: string | null) => void;
  ariaLabel?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const initial = parseIso(value) ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const rect = wrapRef.current?.getBoundingClientRect();
    setOpenUp(Boolean(rect && window.innerHeight - rect.bottom < 320));
    const target = parseIso(value);
    if (target) {
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
    }
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, value]);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const cells: Array<number | null> = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={ariaLabel}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={`w-full h-9 px-3 rounded-md border border-input bg-background hover:border-ring flex items-center gap-2 text-xs text-left cursor-pointer transition-colors ${
            value ? 'text-foreground' : 'text-muted-foreground'
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="truncate flex-1">{value ? formatDisplay(value) : placeholder}</span>
          {value && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={(e) => { e.stopPropagation(); onChange(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange(null); } }}
              className="text-muted-foreground hover:text-foreground p-0.5 rounded-sm"
            >
              <X className="w-3 h-3" />
            </span>
          )}
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Calendar"
          className={`absolute left-0 z-[75] w-[264px] rounded-xl border border-border bg-popover text-popover-foreground p-3 shadow-2xl space-y-2.5 ${
            openUp ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]'
          }`}
        >
          <div className="flex items-center justify-between px-0.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="w-7 h-7 shrink-0 rounded-md border border-border hover:bg-accent flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-semibold text-foreground">{monthLabel}</span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="w-7 h-7 shrink-0 rounded-md border border-border hover:bg-accent flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[0.625rem] font-medium text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((day, idx) => {
              if (!day) return <div key={idx} className="h-8" />;
              const iso = toIso(viewYear, viewMonth, day);
              const isSelected = iso === value;
              const isToday = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => { onChange(iso); setOpen(false); }}
                  className={`h-8 rounded-md text-[0.6875rem] font-medium cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : isToday
                        ? 'bg-secondary text-foreground border border-border'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between text-[0.6875rem]">
            <button
              type="button"
              onClick={() => { onChange(todayIso); setOpen(false); }}
              className="px-2 py-1 rounded-sm hover:bg-accent text-sky-500 font-medium cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => { onChange(null); setOpen(false); }}
              className="px-2 py-1 rounded-sm hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
