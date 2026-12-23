import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ContentKind, DiscoveredItem } from '@/lib/schemas';

const KIND_DOT: Record<ContentKind, string> = {
  video: 'bg-sky-400/15 border-sky-400/30 text-sky-200',
  short: 'bg-fuchsia-400/15 border-fuchsia-400/30 text-fuchsia-200',
  post: 'bg-amber-400/15 border-amber-400/30 text-amber-200',
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Monthly Content Calendar driven by `meta.scheduledFor` */
export function CalendarView({ items }: { items: DiscoveredItem[] }) {
  const initial = items.find((i) => i.meta.scheduledFor)?.meta.scheduledFor;
  const startDate = initial ? new Date(initial + 'T00:00:00') : new Date();
  const [year, setYear] = useState(startDate.getFullYear());
  const [month, setMonth] = useState(startDate.getMonth());

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Date(year, month, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const todayStr = new Date().toISOString().slice(0, 10);

  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const cells: Array<number | null> = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const unscheduled = items.filter((i) => !i.meta.scheduledFor);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/[0.08] bg-surface overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="text-sm font-semibold">{monthLabel}</h2>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="w-7 h-7 rounded-md border border-white/[0.08] hover:bg-white/[0.06] flex items-center justify-center cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => { const t = new Date(); setYear(t.getFullYear()); setMonth(t.getMonth()); }} className="h-7 px-2.5 rounded-md border border-white/[0.08] text-[11px] hover:bg-white/[0.06] cursor-pointer">
              Today
            </button>
            <button type="button" onClick={() => shift(1)} aria-label="Next month" className="w-7 h-7 rounded-md border border-white/[0.08] hover:bg-white/[0.06] flex items-center justify-center cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-white/[0.06] text-[10px] uppercase tracking-wider text-ink-muted">
          {WEEKDAYS.map((w) => (
            <div key={w} className="px-2.5 py-2 border-r last:border-r-0 border-white/[0.05]">{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((day, idx) => {
            const iso = day ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
            const dayItems = day ? items.filter((i) => i.meta.scheduledFor === iso) : [];
            const isToday = iso === todayStr;
            return (
              <div
                key={idx}
                className={`min-h-[96px] p-2 border-b border-r border-white/[0.05] space-y-1 ${day ? 'bg-canvas/40' : 'bg-surface/60'}`}
              >
                {day && (
                  <div className={`text-[10.5px] font-mono w-5 h-5 rounded-full flex items-center justify-center ${isToday ? 'bg-white text-black font-bold' : 'text-ink-muted'}`}>
                    {day}
                  </div>
                )}
                {dayItems.map((it) => (
                  <Link
                    key={`${it.channelSlug}-${it.kind}-${it.slug}`}
                    to="/items/$channelSlug/$kind/$itemSlug"
                    params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }}
                    className={`block px-1.5 py-1 rounded border text-[10px] truncate hover:brightness-125 ${KIND_DOT[it.kind]}`}
                  >
                    {it.meta.title || it.slug}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {unscheduled.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-surface p-4 space-y-2">
          <div className="text-[11px] uppercase tracking-wider text-ink-muted">Unscheduled ({unscheduled.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {unscheduled.map((it) => (
              <Link
                key={`${it.channelSlug}-${it.kind}-${it.slug}`}
                to="/items/$channelSlug/$kind/$itemSlug"
                params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }}
                className={`px-2 py-1 rounded border text-[11px] hover:brightness-125 ${KIND_DOT[it.kind]}`}
              >
                {it.meta.title || it.slug}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
