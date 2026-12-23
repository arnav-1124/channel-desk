import { Fragment, useCallback, useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AlertCircle, CalendarDays, Columns3, FolderOpen, List, Plus, RefreshCw, Search, Sparkles } from 'lucide-react';
import { useWorkspace } from '@/app/WorkspaceContext';
import { Checkbox } from '@/components/ui/Checkbox';
import { Select } from '@/components/ui/Select';
import { Tooltip } from '@/components/ui/Tooltip';
import { CreateChannelModal, CreateItemModal } from '@/features/dashboard/CreateModals';
import { CalendarView } from '@/features/dashboard/CalendarView';
import { ItemCard, KindBadge } from '@/features/dashboard/ItemCard';
import { compareKanbanItems, computeReorderUpdates, itemIdentity } from '@/features/dashboard/kanbanOrder';
import { useKanbanDrag, type KanbanDropTarget } from '@/features/dashboard/useKanbanDrag';
import { STATUS_LABELS, STATUS_ORDER, type ContentKind, type ContentStatus, type DiscoveredItem } from '@/lib/schemas';

export const Route = createFileRoute('/')({
  component: OverviewPage,
});

const FUNNEL_COLORS: Record<ContentStatus, string> = {
  idea: 'bg-zinc-600',
  script: 'bg-sky-500/70',
  audio: 'bg-cyan-500/70',
  production: 'bg-indigo-500/80',
  edit: 'bg-violet-500/80',
  review: 'bg-amber-400/85',
  ready: 'bg-emerald-400',
  published: 'bg-white',
};

function OverviewPage() {
  const { scan, busy, error, inTauri, clearError, connectFolder, rescan, createSample, createChannel, createItem, updateItem, applyMetaUpdates, bulkSetStatus } = useWorkspace();
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'calendar'>('kanban');
  const [channelFilter, setChannelFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<'all' | ContentKind>('all');
  const [search, setSearch] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ContentStatus>('ready');
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [showNewItem, setShowNewItem] = useState(false);

  const itemKey = itemIdentity;

  const filtered = useMemo(() => {
    const items = scan?.items ?? [];
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (channelFilter !== 'all' && it.channelSlug !== channelFilter) return false;
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (q && !`${it.meta.title} ${it.slug} ${it.channelSlug} ${it.meta.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [scan, channelFilter, kindFilter, search]);

  const kanbanColumns = useMemo(() => {
    const map = {} as Record<ContentStatus, DiscoveredItem[]>;
    for (const s of STATUS_ORDER) map[s] = [];
    for (const it of filtered) map[it.meta.status].push(it);
    for (const s of STATUS_ORDER) map[s].sort(compareKanbanItems);
    return map;
  }, [filtered]);

  const handleStatusChange = useCallback(
    async (item: DiscoveredItem, next: ContentStatus) => {
      if (item.meta.status === next) return;
      try {
        await updateItem({ ...item.meta, status: next });
      } catch {
        // Error is already surfaced in WorkspaceContext error banner
      }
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
      } catch {
        // Error is already surfaced in WorkspaceContext error banner
      }
    },
    [kanbanColumns, applyMetaUpdates],
  );

  const { draggingKey, draggingStatus, dropTarget, startPointerDrag, dragGhost } = useKanbanDrag(
    (item, target) => void handleKanbanDrop(item, target),
  );

  const today = new Date().toISOString().slice(0, 10);
  const counts = useMemo(() => {
    const items = scan?.items ?? [];
    return {
      channels: scan?.channels.length ?? 0,
      videos: items.filter((i) => i.kind === 'video').length,
      shorts: items.filter((i) => i.kind === 'short').length,
      posts: items.filter((i) => i.kind === 'post').length,
      ready: items.filter((i) => i.meta.status === 'ready').length,
      warnings: items.reduce((s, i) => s + i.warnings.length, 0),
      overdue: items.filter((i) => i.meta.scheduledFor && i.meta.scheduledFor < today && i.meta.status !== 'published').length,
    };
  }, [scan, today]);

  const selectedItems = filtered.filter((it) => selectedKeys.includes(itemKey(it)));
  const allSelected = filtered.length > 0 && selectedKeys.length === filtered.length;
  const someSelected = selectedKeys.length > 0 && selectedKeys.length < filtered.length;

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Drag cards across stages, schedule on the calendar, and sync 2-way with your folder in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scan && (
            <>
              <button type="button" disabled={busy} onClick={() => setShowNewChannel(true)} className="h-8 px-3 rounded-md border border-white/[0.1] bg-elevated text-xs hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Channel
              </button>
              {scan.channels.length > 0 && (
                <button type="button" disabled={busy} onClick={() => setShowNewItem(true)} className="h-8 px-3 rounded-md border border-white/[0.1] bg-elevated text-xs hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> New Item
                </button>
              )}
              <button type="button" disabled={busy} onClick={() => void rescan()} className="h-8 px-3 rounded-md border border-white/[0.1] bg-elevated text-xs hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Rescan
              </button>
            </>
          )}
          <button type="button" disabled={busy} onClick={() => void connectFolder()} className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
            <FolderOpen className="w-3.5 h-3.5" /> {scan ? 'Switch Folder' : 'Connect Folder'}
          </button>
        </div>
      </header>

      {!inTauri && (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Browser preview mode. Connect a real drive folder inside <code className="font-mono">npm run tauri dev</code>.</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={clearError} className="text-[11px] underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {!scan ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-surface p-12 text-center space-y-3">
          <p className="text-sm font-medium text-ink-primary">No channel folder connected yet</p>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Connect any folder on any local or cloud-synced drive (like <code className="text-ink-secondary">D:\ChannelDesk-Demo</code>).
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            <StatCard label="Channels" value={counts.channels} />
            <StatCard label="Videos" value={counts.videos} />
            <StatCard label="Shorts" value={counts.shorts} />
            <StatCard label="Posts" value={counts.posts} />
            <StatCard label="Ready" value={counts.ready} accent="text-emerald-400" />
            <StatCard label="Overdue" value={counts.overdue} accent={counts.overdue > 0 ? 'text-red-400' : undefined} />
            <StatCard label="Warnings" value={counts.warnings} accent={counts.warnings > 0 ? 'text-amber-300' : undefined} />
          </div>

          {scan.items.length > 0 && (
            <div className="rounded-lg border border-white/[0.08] bg-surface px-4 py-2.5 flex items-center gap-3 text-[11px]">
              <span className="text-ink-muted shrink-0">Funnel</span>
              <div className="flex-1 h-2 rounded-full bg-canvas overflow-hidden flex gap-px">
                {STATUS_ORDER.map((s) => {
                  const n = scan.items.filter((i) => i.meta.status === s).length;
                  if (n === 0) return null;
                  return (
                    <Tooltip key={s} content={`${STATUS_LABELS[s]}: ${n} item${n === 1 ? '' : 's'}`} side="top">
                      <div className={`${FUNNEL_COLORS[s]} h-full cursor-pointer hover:brightness-125`} style={{ width: `${(n / scan.items.length) * 100}%` }} />
                    </Tooltip>
                  );
                })}
              </div>
              <span className="font-mono text-ink-secondary shrink-0">{counts.ready}/{scan.items.length} ready</span>
            </div>
          )}

          {scan.channels.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.1] bg-surface p-10 text-center space-y-3">
              <p className="text-sm font-medium">Folder connected — ready for your first channel</p>
              <div className="flex items-center justify-center gap-2">
                <button type="button" onClick={() => setShowNewChannel(true)} className="h-8 px-3.5 rounded-md bg-white text-black text-xs font-medium hover:bg-white/90 inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Create Channel
                </button>
                <button type="button" disabled={busy} onClick={() => void createSample()} className="h-8 px-3.5 rounded-md border border-white/[0.1] bg-elevated text-xs hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Create Sample Channel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, folder, or tag..." className="w-full h-8 pl-8 pr-3 rounded-md bg-surface border border-white/[0.1] text-xs focus:outline-none focus:border-white/30" />
                </div>
                <Select ariaLabel="Filter by channel" value={channelFilter} onValueChange={setChannelFilter} options={[{ value: 'all', label: 'All Channels' }, ...scan.channels.map((c) => ({ value: c.slug, label: c.name }))]} />
                <Select ariaLabel="Filter by format" value={kindFilter} onValueChange={(v) => setKindFilter(v as 'all' | ContentKind)} options={[{ value: 'all', label: 'All Formats' }, { value: 'video', label: 'Videos' }, { value: 'short', label: 'Shorts' }, { value: 'post', label: 'Posts' }]} />
                <div className="ml-auto inline-flex rounded-md border border-white/[0.1] bg-surface p-0.5">
                  {([['kanban', Columns3, 'Board', 'Kanban view'], ['list', List, 'List', 'List view'], ['calendar', CalendarDays, 'Calendar', 'Calendar view']] as const).map(([id, Icon, label, aria]) => (
                    <button key={id} type="button" aria-label={aria} onClick={() => setViewMode(id)} className={`h-7 px-2.5 rounded text-xs inline-flex items-center gap-1 cursor-pointer ${viewMode === id ? 'bg-white/[0.12] text-white' : 'text-ink-muted hover:text-white'}`}>
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </button>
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
                    const isNoOpSlot =
                      isHovered && draggedOrigIdx !== -1 && dropTarget.index === draggedOrigIdx;
                    const showHighlight = isHovered && !isNoOpSlot;

                    let remainingIdx = 0;
                    const rows = col.map((it) => {
                      const k = itemKey(it);
                      const isSelf = k === draggingKey;
                      const showLineBefore =
                        showHighlight && !isSelf && dropTarget.index === remainingIdx;
                      if (!isSelf) remainingIdx += 1;
                      return (
                        <Fragment key={k}>
                          {showLineBefore && <DropLine />}
                          <ItemCard
                            item={it}
                            isDragging={isSelf}
                            onChangeStatus={handleStatusChange}
                            onPointerDragStart={startPointerDrag}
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
                          showHighlight ? 'border-emerald-400/70 bg-emerald-500/8' : 'border-white/[0.08] bg-surface'
                        }`}
                      >
                        <div className="px-1 flex items-center justify-between text-[11px] shrink-0">
                          <span className="font-semibold uppercase tracking-wider text-ink-secondary">{STATUS_LABELS[status]}</span>
                          <span className="text-ink-muted tabular-nums">{col.length}</span>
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
                    <div className="rounded-lg border border-white/[0.14] bg-elevated px-3.5 py-2 flex flex-wrap items-center gap-3 text-xs">
                      <span className="font-medium text-white">{selectedItems.length} selected</span>
                      <Select compact ariaLabel="Bulk status" value={bulkStatus} onValueChange={(v) => setBulkStatus(v as ContentStatus)} options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
                      <button type="button" disabled={busy} onClick={() => void bulkSetStatus(selectedItems, bulkStatus).then(() => setSelectedKeys([]))} className="h-6 px-2.5 rounded bg-white text-black font-medium text-[11px] cursor-pointer">
                        Apply Status
                      </button>
                      <button type="button" onClick={() => setSelectedKeys([])} className="ml-auto text-ink-muted hover:text-white cursor-pointer">Clear</button>
                    </div>
                  )}
                  <div className="rounded-xl border border-white/[0.08] bg-surface overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-white/[0.08] text-[10.5px] uppercase tracking-wider text-ink-muted">
                        <tr>
                          <th className="py-2.5 px-3 w-9">
                            <Checkbox checked={allSelected} indeterminate={someSelected} ariaLabel="Select all items" onCheckedChange={(checked) => setSelectedKeys(checked ? filtered.map(itemKey) : [])} />
                          </th>
                          <th className="py-2.5 px-3">Title</th>
                          <th className="py-2.5 px-3">Format</th>
                          <th className="py-2.5 px-3">Channel</th>
                          <th className="py-2.5 px-3">Scheduled</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Readiness</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {filtered.map((it) => {
                          const k = itemKey(it);
                          const checked = selectedKeys.includes(k);
                          return (
                            <tr key={k} className={`transition-colors ${checked ? 'bg-white/[0.04]' : 'hover:bg-white/[0.025]'}`}>
                              <td className="py-2.5 px-3">
                                <Checkbox checked={checked} ariaLabel={`Select ${it.meta.title || it.slug}`} onCheckedChange={(c) => setSelectedKeys((prev) => c ? [...prev, k] : prev.filter((x) => x !== k))} />
                              </td>
                              <td className="py-2.5 px-3 font-medium">
                                <Link to="/items/$channelSlug/$kind/$itemSlug" params={{ channelSlug: it.channelSlug, kind: it.kind, itemSlug: it.slug }} className="hover:underline">
                                  {it.meta.title || it.slug}
                                </Link>
                              </td>
                              <td className="py-2.5 px-3"><KindBadge kind={it.kind} /></td>
                              <td className="py-2.5 px-3 text-ink-secondary">{it.channelSlug}</td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-ink-muted">{it.meta.scheduledFor ?? '—'}</td>
                              <td className="py-2.5 px-3">
                                <Select compact value={it.meta.status} onValueChange={(v) => void handleStatusChange(it, v as ContentStatus)} options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
                              </td>
                              <td className="py-2.5 px-3 text-ink-muted">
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
        </>
      )}

      {dragGhost}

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

function StatCard({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <div className="rounded-lg border border-white/[0.08] bg-surface px-3.5 py-2.5">
      <div className="text-[10px] text-ink-muted uppercase tracking-wider">{label}</div>
      <div className={`text-xl font-semibold mt-0.5 tabular-nums ${accent ?? 'text-ink-primary'}`}>{value}</div>
    </div>
  );
}
