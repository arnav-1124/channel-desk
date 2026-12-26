import { memo } from 'react';
import { Link } from '@tanstack/react-router';
import { CalendarDays, Film, GripVertical, MessageSquare, Smartphone } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import { STATUS_LABELS, STATUS_ORDER, type ContentKind, type ContentStatus, type DiscoveredItem } from '@/lib/schemas';

const KIND_META: Record<ContentKind, { label: string; icon: typeof Film; cls: string }> = {
  video: { label: 'Video', icon: Film, cls: 'text-sky-600 dark:text-sky-300 bg-sky-500/10 border-sky-500/25' },
  short: { label: 'Short', icon: Smartphone, cls: 'text-fuchsia-600 dark:text-fuchsia-300 bg-fuchsia-500/10 border-fuchsia-500/25' },
  post: { label: 'Post', icon: MessageSquare, cls: 'text-amber-600 dark:text-amber-300 bg-amber-500/10 border-amber-500/25' },
};

export function KindBadge({ kind }: { kind: ContentKind }) {
  const cfg = KIND_META[kind];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border text-[0.625rem] font-medium ${cfg.cls}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

export const ItemCard = memo(function ItemCard({
  item,
  isDragging = false,
  onChangeStatus,
  onPointerDragStart,
  onOpen,
}: {
  item: DiscoveredItem;
  isDragging?: boolean;
  onChangeStatus: (item: DiscoveredItem, next: ContentStatus) => void;
  onPointerDragStart?: (item: DiscoveredItem, e: React.PointerEvent<HTMLDivElement>) => void;
  onOpen?: (item: DiscoveredItem) => void;
}) {
  const shownWarnings = item.warnings.slice(0, 3);
  const extraCount = item.warnings.length - shownWarnings.length;
  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = Boolean(item.meta.scheduledFor && item.meta.scheduledFor < today && item.meta.status !== 'published');

  return (
    <div
      data-item-card={`${item.channelSlug}|${item.kind}|${item.slug}`}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement;
        // Let clicks on interactive controls (status dropdown, buttons, inputs) behave normally
        if (target.closest('button, [role="combobox"], input, textarea, select')) return;
        onPointerDragStart?.(item, e);
      }}
      className={`rounded-lg border bg-card p-3 space-y-2.5 transition-all select-none touch-none cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-30 border-ring' : 'border-border hover:border-foreground/25'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <GripVertical className="w-3 h-3 text-muted-foreground/50 shrink-0" />
          <KindBadge kind={item.kind} />
        </div>
        <Select
          compact
          ariaLabel={`Status for ${item.meta.title || item.slug}`}
          value={item.meta.status}
          onValueChange={(v) => onChangeStatus(item, v as ContentStatus)}
          options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
        />
      </div>

      {onOpen ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpen(item)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen(item);
            }
          }}
          className="block group cursor-grab active:cursor-grabbing focus:outline-none"
        >
          <div className="text-xs font-medium text-foreground group-hover:underline line-clamp-2 leading-snug">
            {item.meta.title || item.slug}
          </div>
          <div className="text-[0.65625rem] text-muted-foreground mt-0.5 flex items-center justify-between gap-2">
            <span className="truncate">{item.channelSlug}</span>
            {item.meta.scheduledFor && (
              <span className={`inline-flex items-center gap-1 shrink-0 font-mono text-[0.59375rem] ${isOverdue ? 'text-rose-500' : 'text-muted-foreground'}`}>
                <CalendarDays className="w-2.5 h-2.5" />
                {item.meta.scheduledFor.slice(5)}
              </span>
            )}
          </div>
        </div>
      ) : (
        <Link
          to="/items/$channelSlug/$kind/$itemSlug"
          params={{ channelSlug: item.channelSlug, kind: item.kind, itemSlug: item.slug }}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          className="block group cursor-grab active:cursor-grabbing"
        >
          <div className="text-xs font-medium text-foreground group-hover:underline line-clamp-2 leading-snug">
            {item.meta.title || item.slug}
          </div>
          <div className="text-[0.65625rem] text-muted-foreground mt-0.5 flex items-center justify-between gap-2">
            <span className="truncate">{item.channelSlug}</span>
            {item.meta.scheduledFor && (
              <span className={`inline-flex items-center gap-1 shrink-0 font-mono text-[0.59375rem] ${isOverdue ? 'text-rose-500' : 'text-muted-foreground'}`}>
                <CalendarDays className="w-2.5 h-2.5" />
                {item.meta.scheduledFor.slice(5)}
              </span>
            )}
          </div>
        </Link>
      )}

      {item.warnings.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {shownWarnings.map((w) => (
            <span key={w} className="px-1.5 py-0.5 rounded-sm bg-amber-500/10 border border-amber-500/25 text-[0.59375rem] text-amber-700 dark:text-amber-300">
              {w}
            </span>
          ))}
          {extraCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-sm bg-secondary text-[0.59375rem] text-muted-foreground">+{extraCount}</span>
          )}
        </div>
      ) : (
        <div className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-medium">All checks clear</div>
      )}
    </div>
  );
});
