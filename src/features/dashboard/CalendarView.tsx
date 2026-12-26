import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ContentKind, DiscoveredItem } from '@/lib/schemas';

const KIND_DOT: Record<ContentKind, string> = {
  video: 'bg-sky-500/12 border-sky-500/30 text-sky-700 dark:text-sky-300',
  short: 'bg-fuchsia-500/12 border-fuchsia-500/30 text-fuchsia-700 dark:text-fuchsia-300',
  post: 'bg-amber-500/12 border-amber-500/30 text-amber-700 dark:text-amber-300',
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
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">{monthLabel}</h2>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="w-7 h-7 shrink-0 rounded-md border border-border hover:bg-accent text-foreground flex items-center justify-center cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => { const t = new Date(); setYear(t.getFullYear()); setMonth(t.getMonth()); }} className="h-7 px-2.5 rounded-md border border-border text-[0.6875rem] text-foreground hover:bg-accent cursor-pointer">
              Today
            </button>
            <button type="button" onClick={() => shift(1)} aria-label="Next month" className="w-7 h-7 shrink-0 rounded-md border border-border hover:bg-accent text-foreground flex items-center justify-center cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-border text-[0.625rem] uppercase tracking-wider text-muted-foreground bg-muted/40">
          {WEEKDAYS.map((w) => (
            <div key={w} className="px-2.5 py-2 border-r last:border-r-0 border-border">{w}</div>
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
                className={`min-h-[96px] p-2 border-b border-r border-border space-y-1 ${day ? 'bg-background/60' : 'bg-muted/30'}`}
              >
                {day && (
                  <div className={`text-[0.65625rem] font-mono w-5 h-5 rounded-full flex items-center justify-center ${isToday ? 'bg-primary text-primary-foreground font-bold' : 'text-muted-foreground'}`}>
                    {day}
                  </div>
                )}
                {dayItems.map((it) => (
                  <Link
                    key={`${it.channelSlug}-${it.kind}-${it.slug}`}
                    to="/items/$channelSlug/$kind/$itemSlug"
                    params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }}
                    className={`block px-1.5 py-1 rounded-sm border text-[0.625rem] truncate hover:brightness-125 ${KIND_DOT[it.kind]}`}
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
        <div className="rounded-xl border border-border bg-card p-4 space-y-2">
          <div className="text-[0.6875rem] uppercase tracking-wider text-muted-foreground">Unscheduled ({unscheduled.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {unscheduled.map((it) => (
              <Link
                key={`${it.channelSlug}-${it.kind}-${it.slug}`}
                to="/items/$channelSlug/$kind/$itemSlug"
                params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }}
                className={`px-2 py-1 rounded-sm border text-[0.6875rem] hover:brightness-125 ${KIND_DOT[it.kind]}`}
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
