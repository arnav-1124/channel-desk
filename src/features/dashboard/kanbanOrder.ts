import type { ContentItemMeta, ContentStatus, DiscoveredItem } from '@/lib/schemas';

const STEP = 1000;

export function itemIdentity(it: Pick<DiscoveredItem, 'channelSlug' | 'kind' | 'slug'>): string {
  return `${it.channelSlug}|${it.kind}|${it.slug}`;
}

function hasPosition(it: DiscoveredItem): boolean {
  return typeof it.meta.position === 'number' && Number.isFinite(it.meta.position);
}

/**
 * Deterministic Kanban column order:
 * Positioned items come first in ascending `position` order; unpositioned items
 * follow in stable `(channelSlug, kind, slug)` order.
 */
export function compareKanbanItems(a: DiscoveredItem, b: DiscoveredItem): number {
  const aHas = hasPosition(a);
  const bHas = hasPosition(b);
  if (aHas && bHas) {
    const diff = (a.meta.position as number) - (b.meta.position as number);
    if (diff !== 0) return diff;
  } else if (aHas !== bHas) {
    return aHas ? -1 : 1;
  }
  return (
    a.channelSlug.localeCompare(b.channelSlug) ||
    a.kind.localeCompare(b.kind) ||
    a.slug.localeCompare(b.slug)
  );
}

/**
 * Computes the minimal list of `ContentItemMeta` writes required to place `dragged`
 * into `targetColSorted` at `dropIndex` (0..=remaining.length).
 *
 * Uses fractional midpoint spacing whenever neighbors are already cleanly ordered,
 * so most drags only rewrite a single `meta.json` file.
 */
export function computeReorderUpdates(
  targetColSorted: DiscoveredItem[],
  dragged: DiscoveredItem,
  targetStatus: ContentStatus,
  dropIndex: number,
): ContentItemMeta[] {
  const draggedId = itemIdentity(dragged);
  const remaining = targetColSorted.filter((it) => itemIdentity(it) !== draggedId);
  const clampedIndex = Math.max(0, Math.min(remaining.length, dropIndex));

  // No-op if dropped back into its exact original slot in the same column
  if (dragged.meta.status === targetStatus) {
    const originalIndex = targetColSorted.findIndex((it) => itemIdentity(it) === draggedId);
    if (originalIndex === clampedIndex) return [];
  }

  // Empty target column
  if (remaining.length === 0) {
    return [{ ...dragged.meta, status: targetStatus, position: STEP }];
  }

  // Try fast single-file midpoint insertion if the relevant neighbor(s) have distinct numeric positions
  const prev = clampedIndex > 0 ? remaining[clampedIndex - 1] : null;
  const next = clampedIndex < remaining.length ? remaining[clampedIndex] : null;
  const prevPos = prev && hasPosition(prev) ? (prev.meta.position as number) : null;
  const nextPos = next && hasPosition(next) ? (next.meta.position as number) : null;

  let fastPos: number | null = null;
  if (!prev && nextPos !== null) {
    fastPos = nextPos - STEP;
  } else if (prev && !next && prevPos !== null) {
    fastPos = prevPos + STEP;
  } else if (prevPos !== null && nextPos !== null && nextPos - prevPos > 0.0001) {
    fastPos = (prevPos + nextPos) / 2;
  }

  const othersAllPositioned = remaining.every(hasPosition);
  if (fastPos !== null && othersAllPositioned) {
    return [{ ...dragged.meta, status: targetStatus, position: fastPos }];
  }

  // First time ordering an unpositioned column (or positions converged): normalize spacing cleanly
  const nextOrder = [...remaining];
  nextOrder.splice(clampedIndex, 0, dragged);

  const updates: ContentItemMeta[] = [];
  nextOrder.forEach((it, idx) => {
    const newPos = (idx + 1) * STEP;
    const statusChanged = it.meta.status !== targetStatus;
    const posChanged = it.meta.position !== newPos;
    if (statusChanged || posChanged) {
      updates.push({
        ...it.meta,
        status: itemIdentity(it) === draggedId ? targetStatus : it.meta.status,
        position: newPos,
      });
    }
  });
  return updates;
}
