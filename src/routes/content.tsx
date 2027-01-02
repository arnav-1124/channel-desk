import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { AlertCircle, CalendarDays, Columns3, List, Plus, RefreshCw, Search } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Checkbox } from '@/components/ui/Checkbox';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Tooltip } from '@/components/ui/Tooltip';
import { CreateChannelModal, CreateItemModal } from '@/features/dashboard/CreateModals';
import { CalendarView } from '@/features/dashboard/CalendarView';
import { ItemCard, KindBadge } from '@/features/dashboard/ItemCard';
import { compareKanbanItems, computeReorderUpdates, itemIdentity } from '@/features/dashboard/kanbanOrder';
import { useKanbanDrag, type KanbanDropTarget } from '@/features/dashboard/useKanbanDrag';
import { ItemEditDrawer } from '@/features/items/ItemEditDrawer';
import { STATUS_LABELS, STATUS_ORDER, type ContentKind, type ContentStatus, type DiscoveredItem } from '@/lib/schemas';

export const Route = createFileRoute('/content')({
  validateSearch: (search: Record<string, unknown>): { channel?: string; kind?: ContentKind } => ({
    channel: typeof search.channel === 'string' ? search.channel : undefined,
    kind:
      search.kind === 'video' || search.kind === 'short' || search.kind === 'post'
        ? (search.kind as ContentKind)
        : undefined,
  }),
  component: ContentPipelinePage,
});

const FUNNEL_COLORS: Record<ContentStatus, string> = {
  idea: 'bg-zinc-500',
  script: 'bg-sky-500',
  audio: 'bg-cyan-500',
  production: 'bg-indigo-500',
  edit: 'bg-violet-500',
  review: 'bg-amber-500',
  ready: 'bg-emerald-500',
  published: 'bg-primary',
};

function ContentPipelinePage() {
  const searchParams = Route.useSearch();
  const { scan, busy, error, clearError, rescan, createChannel, createItem, updateItem, applyMetaUpdates, bulkSetStatus } = useWorkspace();

  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'calendar'>('kanban');
  const [channelFilter, setChannelFilter] = useState(searchParams.channel ?? 'all');
  const [kindFilter, setKindFilter] = useState<'all' | ContentKind>(searchParams.kind ?? 'all');
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ContentStatus>('ready');
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [showNewItem, setShowNewItem] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  useEffect(() => {
    setChannelFilter(searchParams.channel ?? 'all');
    setKindFilter(searchParams.kind ?? 'all');
  }, [searchParams.channel, searchParams.kind]);

  const itemKey = itemIdentity;

  const filtered = useMemo(() => {
    const items = scan?.items ?? [];
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (!showArchived && it.meta.archived) return false;
      if (channelFilter !== 'all' && it.channelSlug !== channelFilter) return false;
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (q && !`${it.meta.title} ${it.slug} ${it.channelSlug} ${it.meta.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [scan, showArchived, channelFilter, kindFilter, search]);

  const kanbanColumns = useMemo(() => {
    const map = {} as Record<ContentStatus, DiscoveredItem[]>;
    for (const s of STATUS_ORDER) map[s] = [];
    for (const it of filtered) map[it.meta.status].push(it);
    for (const s of STATUS_ORDER) map[s].sort(compareKanbanItems);
    return map;
  }, [filtered]);

  const editingItem = useMemo(
    () => (editingKey ? scan?.items.find((i) => itemKey(i) === editingKey) ?? null : null),
    [editingKey, scan],
  );

  const handleStatusChange = useCallback(
    async (item: DiscoveredItem, next: ContentStatus) => {
      if (item.meta.status === next) return;
      try {
        await updateItem({ ...item.meta, status: next });
      } catch { /* surfaced by context */ }
    },
    [updateItem],
  );

  const handleKanbanDrop = useCallback(
    async (item: DiscoveredItem, target: KanbanDropTarget) => {
      const targetCol = kanbanColumns[target.col];
      const updates = computeReorderUpdates(targetCol, item, target.col, target.index);
      if (updates.length === 0) return;
      const movedStage = item.meta.status !== target.col;
      const label = movedStage
        ? `Moved "${item.meta.title || item.slug}" to ${STATUS_LABELS[target.col]}`
        : `Reordered "${item.meta.title || item.slug}"`;
      try {
        await applyMetaUpdates(updates, label);
      } catch { /* surfaced by context */ }
    },
    [kanbanColumns, applyMetaUpdates],
  );

  const { draggingKey, draggingStatus, dropTarget, startPointerDrag, dragGhost } = useKanbanDrag(
    (item, target) => void handleKanbanDrop(item, target),
  );

  const handleOpenItem = useCallback((it: DiscoveredItem) => {
    setEditingKey(itemIdentity(it));
  }, []);

  const selectedItems = filtered.filter((it) => selectedKeys.includes(itemKey(it)));
  const allSelected = filtered.length > 0 && selectedKeys.length === filtered.length;
  const someSelected = selectedKeys.length > 0 && selectedKeys.length < filtered.length;
  const readyCount = filtered.filter((i) => i.meta.status === 'ready').length;

  return (
    <div className="p-3.5 sm:p-5 lg:p-6 max-w-[1440px] mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Content Board</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Create videos, Shorts, and posts, drag cards across stages, reorder inside any column, and click any card to edit in a side panel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scan && (
            <>
              <button type="button" disabled={busy} onClick={() => setShowNewChannel(true)} className="h-8 px-3 rounded-md border border-border bg-card text-xs text-foreground hover:bg-accent inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> Channel
              </button>
              {scan.channels.length > 0 && (
                <button type="button" disabled={busy} onClick={() => setShowNewItem(true)} className="h-8 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> New Content
                </button>
              )}
              <button type="button" disabled={busy} onClick={() => void rescan()} className="h-8 px-3 rounded-md border border-border bg-card text-xs text-foreground hover:bg-accent inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
                <RefreshCw className={`w-3.5 h-3.5 text-muted-foreground shrink-0 ${busy ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={clearError} className="text-[0.6875rem] underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {!scan || scan.channels.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-xs text-muted-foreground">
          Connect a folder and create or import a channel first.
        </div>
      ) : (
        <>
          {filtered.length > 0 && (
            <div className="rounded-lg border border-border bg-card px-4 py-2.5 flex items-center gap-3 text-[0.6875rem]">
              <span className="text-muted-foreground shrink-0">Progress</span>
              <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden flex gap-px">
                {STATUS_ORDER.map((s) => {
                  const n = filtered.filter((i) => i.meta.status === s).length;
                  if (n === 0) return null;
                  return (
                    <Tooltip key={s} content={`${STATUS_LABELS[s]}: ${n} item${n === 1 ? '' : 's'}`} side="top">
                      <div className={`${FUNNEL_COLORS[s]} h-full cursor-pointer hover:brightness-125`} style={{ width: `${(n / filtered.length) * 100}%` }} />
                    </Tooltip>
                  );
                })}
              </div>
              <span className="font-mono text-muted-foreground shrink-0">{readyCount}/{filtered.length} ready</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-sky-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, folder, or tag..." className="w-full h-8 pl-8 pr-3 rounded-md bg-card border border-input text-foreground text-xs focus:outline-none focus:border-ring" />
            </div>
            <Select ariaLabel="Filter by channel" value={channelFilter} onValueChange={setChannelFilter} options={[{ value: 'all', label: 'All My Channels' }, ...scan.channels.map((c) => ({ value: c.slug, label: c.name }))]} />
            <Select ariaLabel="Filter by format" value={kindFilter} onValueChange={(v) => setKindFilter(v as 'all' | ContentKind)} options={[{ value: 'all', label: 'All Formats' }, { value: 'video', label: 'Videos' }, { value: 'short', label: 'Shorts' }, { value: 'post', label: 'Posts' }]} />
            <Tooltip content="Include items you previously archived" side="bottom">
              <label className="inline-flex items-center gap-2 px-2 text-xs text-muted-foreground cursor-pointer">
                <Switch checked={showArchived} onCheckedChange={setShowArchived} ariaLabel="Show archived items" />
                <span>Show Archived</span>
              </label>
            </Tooltip>
            <div className="ml-auto inline-flex rounded-md border border-border bg-card p-0.5">
              {([
                ['kanban', Columns3, 'Board', 'Kanban view', 'Drag cards between stages or reorder inside a column', 'text-violet-500'],
                ['list', List, 'List', 'List view', 'Compact table with checkboxes for bulk stage updates', 'text-sky-500'],
                ['calendar', CalendarDays, 'Calendar', 'Calendar view', 'Monthly view of uploaded and scheduled dates', 'text-amber-500'],
              ] as const).map(([id, Icon, label, aria, tip, color]) => (
                <Tooltip key={id} content={tip} side="bottom">
                  <button type="button" aria-label={aria} onClick={() => setViewMode(id)} className={`h-7 px-2.5 rounded-sm text-xs inline-flex items-center gap-1 cursor-pointer ${viewMode === id ? 'bg-accent text-accent-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}>
                    <Icon className={`w-3.5 h-3.5 ${color}`} /> {label}
                  </button>
                </Tooltip>
              ))}
            </div>
          </div>

          {viewMode === 'kanban' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {STATUS_ORDER.map((status) => {
                const col = kanbanColumns[status];
                const isHovered = dropTarget?.col === status;
                const draggedOrigIdx =
                  draggingKey && draggingStatus === status
                    ? col.findIndex((it) => itemKey(it) === draggingKey)
                    : -1;
                const isNoOpSlot = isHovered && draggedOrigIdx !== -1 && dropTarget.index === draggedOrigIdx;
                const showHighlight = isHovered && !isNoOpSlot;

                let remainingIdx = 0;
                const rows = col.map((it) => {
                  const k = itemKey(it);
                  const isSelf = k === draggingKey;
                  const showLineBefore = showHighlight && !isSelf && dropTarget.index === remainingIdx;
                  if (!isSelf) remainingIdx += 1;
                  return (
                    <Fragment key={k}>
                      {showLineBefore && <DropLine />}
                      <ItemCard
                        item={it}
                        isDragging={isSelf}
                        onChangeStatus={handleStatusChange}
                        onPointerDragStart={startPointerDrag}
                        onOpen={handleOpenItem}
                      />
                    </Fragment>
                  );
                });
                const showLineAtEnd = showHighlight && dropTarget.index >= remainingIdx;

                return (
                  <section
                    key={status}
                    data-status-col={status}
                    className={`rounded-xl border p-2.5 space-y-2.5 flex flex-col max-h-[420px] transition-colors ${
                      showHighlight ? 'border-emerald-500/70 bg-emerald-500/10' : 'border-border bg-secondary/50'
                    }`}
                  >
                    <div className="px-1 flex items-center justify-between text-[0.6875rem] shrink-0">
                      <span className="font-semibold uppercase tracking-wider text-muted-foreground">{STATUS_LABELS[status]}</span>
                      <span className="text-muted-foreground tabular-nums">{col.length}</span>
                    </div>
                    <div className="space-y-2 overflow-y-auto pr-0.5 min-h-[84px]">
                      {rows}
                      {showLineAtEnd && <DropLine />}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {viewMode === 'list' && (
            <div className="space-y-2.5">
              {selectedItems.length > 0 && (
                <div className="rounded-lg border border-border bg-secondary px-3.5 py-2 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-medium text-foreground">{selectedItems.length} selected</span>
                  <Select compact ariaLabel="Bulk status" value={bulkStatus} onValueChange={(v) => setBulkStatus(v as ContentStatus)} options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
                  <button type="button" disabled={busy} onClick={() => void bulkSetStatus(selectedItems, bulkStatus).then(() => setSelectedKeys([]))} className="h-6 px-2.5 rounded-sm bg-primary text-primary-foreground font-medium text-[0.6875rem] cursor-pointer">
                    Apply Stage
                  </button>
                  <button type="button" onClick={() => setSelectedKeys([])} className="ml-auto text-muted-foreground hover:text-foreground cursor-pointer">Clear</button>
                </div>
              )}
              <div className="rounded-xl border border-border bg-card overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-border text-[0.65625rem] uppercase tracking-wider text-muted-foreground bg-muted/40">
                    <tr>
                      <th className="py-2.5 px-3 w-9">
                        <Checkbox checked={allSelected} indeterminate={someSelected} ariaLabel="Select all items" onCheckedChange={(checked) => setSelectedKeys(checked ? filtered.map(itemKey) : [])} />
                      </th>
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3">Format</th>
                      <th className="py-2.5 px-3">Channel</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Stage</th>
                      <th className="py-2.5 px-3">Checks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((it) => {
                      const k = itemKey(it);
                      const checked = selectedKeys.includes(k);
                      return (
                        <tr key={k} className={`transition-colors ${checked ? 'bg-accent/60' : 'hover:bg-accent/35'}`}>
                          <td className="py-2.5 px-3">
                            <Checkbox checked={checked} ariaLabel={`Select ${it.meta.title || it.slug}`} onCheckedChange={(c) => setSelectedKeys((prev) => c ? [...prev, k] : prev.filter((x) => x !== k))} />
                          </td>
                          <td className="py-2.5 px-3 font-medium">
                            <button type="button" onClick={() => handleOpenItem(it)} className="text-left hover:underline text-foreground cursor-pointer">
                              {it.meta.title || it.slug}
                            </button>
                          </td>
                          <td className="py-2.5 px-3"><KindBadge kind={it.kind} /></td>
                          <td className="py-2.5 px-3 text-muted-foreground">{it.channelSlug}</td>
                          <td className="py-2.5 px-3 font-mono text-[0.6875rem] text-muted-foreground">{it.meta.scheduledFor ?? '—'}</td>
                          <td className="py-2.5 px-3">
                            <Select compact value={it.meta.status} onValueChange={(v) => void handleStatusChange(it, v as ContentStatus)} options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground">
                            {it.warnings.length === 0 ? <span className="text-emerald-400">Ready</span> : it.warnings.join(' · ')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewMode === 'calendar' && <CalendarView items={filtered} />}
        </>
      )}

      {dragGhost}

      <ItemEditDrawer item={editingItem} onClose={() => setEditingKey(null)} />

      {showNewChannel && <CreateChannelModal onClose={() => setShowNewChannel(false)} onCreate={createChannel} />}
      {showNewItem && scan && <CreateItemModal channels={scan.channels} onClose={() => setShowNewItem(false)} onCreate={createItem} />}
    </div>
  );
}

function DropLine() {
  return (
    <div data-drop-indicator="true" className="relative h-0 !my-0 pointer-events-none z-10">
      <div className="absolute -top-1 left-0 right-0 h-0.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
    </div>
  );
}
