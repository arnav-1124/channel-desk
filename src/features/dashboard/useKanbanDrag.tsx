import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ContentStatus, DiscoveredItem } from '@/lib/schemas';
import { itemIdentity } from './kanbanOrder';
import { KindBadge } from './ItemCard';

export interface KanbanDropTarget {
  col: ContentStatus;
  /** Insertion index among the column's remaining cards (excluding the dragged card). */
  index: number;
}

interface DragMeta {
  item: DiscoveredItem;
  itemKey: string;
  width: number;
  offsetX: number;
  offsetY: number;
}

interface ColRect {
  status: ContentStatus;
  el: HTMLElement;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function measureColumns(): ColRect[] {
  const nodes = document.querySelectorAll<HTMLElement>('[data-status-col]');
  const rects: ColRect[] = [];
  for (const el of nodes) {
    const status = el.dataset.statusCol as ContentStatus | undefined;
    if (!status) continue;
    const r = el.getBoundingClientRect();
    rects.push({ status, el, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
  }
  return rects;
}

function findColumnAt(cx: number, cy: number, rects: ColRect[]): ColRect | null {
  for (const r of rects) {
    if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
      return r;
    }
  }
  const els = document.elementsFromPoint(cx, cy);
  for (const el of els) {
    const colEl = (el as HTMLElement).closest?.('[data-status-col]') as HTMLElement | null;
    if (colEl?.dataset.statusCol) {
      const match = rects.find((r) => r.el === colEl);
      if (match) return match;
    }
  }
  return null;
}

function computeDropIndex(colEl: HTMLElement, cy: number, draggedKey: string): number {
  const cards = colEl.querySelectorAll<HTMLElement>('[data-item-card]');
  let idx = 0;
  for (const card of cards) {
    if (card.dataset.itemCard === draggedKey) continue;
    const r = card.getBoundingClientRect();
    if (cy < r.top + r.height / 2) {
      return idx;
    }
    idx += 1;
  }
  return idx;
}

function hitTestTarget(cx: number, cy: number, rects: ColRect[], draggedKey: string): KanbanDropTarget | null {
  const col = findColumnAt(cx, cy, rects);
  if (!col) return null;
  return {
    col: col.status,
    index: computeDropIndex(col.el, cy, draggedKey),
  };
}

/**
 * High-performance pointer-event Kanban drag-and-drop for Tauri v2 WebView2.
 * Supports both cross-column stage changes and exact within-column reordering.
 *
 * Key design choices:
 * - Zero React re-renders per pointermove: the ghost card moves via direct GPU
 *   `transform: translate3d(...)` on a ref inside a `document.body` portal.
 * - Anchors the ghost card to the exact grab point (`offsetX`, `offsetY`).
 * - React state only updates when the hovered `(column, insertionIndex)` actually changes.
 */
export function useKanbanDrag(onDrop: (item: DiscoveredItem, target: KanbanDropTarget) => void) {
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dragMeta, setDragMeta] = useState<DragMeta | null>(null);
  const [dropTarget, setDropTarget] = useState<KanbanDropTarget | null>(null);

  const ghostRef = useRef<HTMLDivElement | null>(null);
  const dropTargetRef = useRef<KanbanDropTarget | null>(null);
  const latestPosRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const colRectsRef = useRef<ColRect[]>([]);
  const activeMetaRef = useRef<DragMeta | null>(null);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  useEffect(() => {
    if (!dragMeta || !ghostRef.current) return;
    const x = latestPosRef.current.x - dragMeta.offsetX;
    const y = latestPosRef.current.y - dragMeta.offsetY;
    ghostRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(1.2deg)`;
  }, [dragMeta]);

  useEffect(() => {
    if (!dragMeta) return;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [dragMeta]);

  const startPointerDrag = useCallback((item: DiscoveredItem, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    const cardRect = e.currentTarget.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const offsetX = startX - cardRect.left;
    const offsetY = startY - cardRect.top;
    const itemKey = itemIdentity(item);
    const meta: DragMeta = { item, itemKey, width: cardRect.width, offsetX, offsetY };

    let dragging = false;

    const applyGhostTransform = () => {
      rafRef.current = null;
      const el = ghostRef.current;
      const m = activeMetaRef.current;
      if (!el || !m) return;
      const x = latestPosRef.current.x - m.offsetX;
      const y = latestPosRef.current.y - m.offsetY;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(1.2deg)`;
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('scroll', onScroll, true);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      activeMetaRef.current = null;
      dropTargetRef.current = null;
      colRectsRef.current = [];
      setDraggingKey(null);
      setDragMeta(null);
      setDropTarget(null);
    };

    const onScroll = () => {
      if (dragging) colRectsRef.current = measureColumns();
    };

    const onMove = (ev: PointerEvent) => {
      latestPosRef.current = { x: ev.clientX, y: ev.clientY };

      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
        dragging = true;
        window.getSelection()?.removeAllRanges();
        colRectsRef.current = measureColumns();
        activeMetaRef.current = meta;
        setDraggingKey(itemKey);
        setDragMeta(meta);
      }

      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(applyGhostTransform);
      }

      const next = hitTestTarget(ev.clientX, ev.clientY, colRectsRef.current, itemKey);
      const prev = dropTargetRef.current;
      if (next?.col !== prev?.col || next?.index !== prev?.index) {
        dropTargetRef.current = next;
        setDropTarget(next);
      }
    };

    const onUp = (ev: PointerEvent) => {
      const target = dragging
        ? hitTestTarget(ev.clientX, ev.clientY, colRectsRef.current, itemKey) ?? dropTargetRef.current
        : null;
      cleanup();

      if (!dragging) return;

      // Prevent the card's inner <Link> from navigating when releasing a drag
      const blockClick = (clickEv: MouseEvent) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
      };
      window.addEventListener('click', blockClick, { capture: true, once: true });
      window.setTimeout(() => {
        window.removeEventListener('click', blockClick, { capture: true });
      }, 60);

      if (target) {
        onDropRef.current(item, target);
      }
    };

    const onCancel = () => {
      cleanup();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('scroll', onScroll, true);
  }, []);

  const dragGhost =
    dragMeta && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={ghostRef}
            data-drag-ghost="true"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: dragMeta.width,
              willChange: 'transform',
              pointerEvents: 'none',
              zIndex: 9999,
            }}
            className="rounded-lg border border-ring bg-popover text-popover-foreground p-3 shadow-2xl opacity-95"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <KindBadge kind={dragMeta.item.kind} />
              <span className="text-[0.625rem] text-muted-foreground truncate">{dragMeta.item.channelSlug}</span>
            </div>
            <div className="text-xs font-medium text-foreground line-clamp-2 leading-snug">
              {dragMeta.item.meta.title || dragMeta.item.slug}
            </div>
            {dragMeta.item.warnings.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {dragMeta.item.warnings.slice(0, 2).map((w) => (
                  <span key={w} className="px-1.5 py-0.5 rounded-sm bg-amber-500/10 border border-amber-500/25 text-[0.59375rem] text-amber-700 dark:text-amber-300">
                    {w}
                  </span>
                ))}
              </div>
            )}
          </div>,
          document.body,
        )
      : null;

  return {
    draggingKey,
    draggingStatus: dragMeta?.item.meta.status ?? null,
    dropTarget,
    startPointerDrag,
    dragGhost,
  };
}
