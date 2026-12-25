import { describe, expect, it } from 'vitest';
import { compareKanbanItems, computeReorderUpdates } from '../kanbanOrder';
import type { DiscoveredItem } from '@/lib/schemas';

function makeItem(slug: string, status: DiscoveredItem['meta']['status'], position: number | null = null): DiscoveredItem {
  return {
    slug,
    channelSlug: 'demo',
    kind: 'short',
    folderPath: `/demo/shorts/${slug}`,
    hasMetaJson: true,
    unresolvedNotes: 0,
    assets: [],
    warnings: [],
    meta: {
      slug,
      channelSlug: 'demo',
      kind: 'short',
      title: slug,
      status,
      description: '',
      tags: [],
      hashtags: [],
      pinnedComment: '',
      madeForKids: false,
      category: 'Entertainment',
      language: 'en',
      scheduledFor: null,
      publishedUrl: null,
      position,
      archived: false,
    },
  };
}

describe('kanbanOrder', () => {
  it('sorts positioned items before unpositioned items', () => {
    const items = [makeItem('b', 'idea', null), makeItem('c', 'idea', 2000), makeItem('a', 'idea', 1000)];
    items.sort(compareKanbanItems);
    expect(items.map((i) => i.slug)).toEqual(['a', 'c', 'b']);
  });

  it('uses single-file midpoint insertion when neighbors already have positions', () => {
    const col = [makeItem('a', 'idea', 1000), makeItem('b', 'idea', 2000), makeItem('c', 'idea', 3000)];
    const updates = computeReorderUpdates(col, col[2], 'idea', 1);
    expect(updates).toHaveLength(1);
    expect(updates[0].slug).toBe('c');
    expect(updates[0].position).toBe(1500);
  });

  it('moves before the first item using negative offset', () => {
    const col = [makeItem('a', 'idea', 1000), makeItem('b', 'idea', 2000)];
    const updates = computeReorderUpdates(col, col[1], 'idea', 0);
    expect(updates).toHaveLength(1);
    expect(updates[0].position).toBe(0);
  });

  it('normalizes an unpositioned column on first reorder', () => {
    const col = [makeItem('a', 'idea'), makeItem('b', 'idea'), makeItem('c', 'idea')];
    const updates = computeReorderUpdates(col, col[2], 'idea', 0);
    const bySlug = Object.fromEntries(updates.map((u) => [u.slug, u.position]));
    expect(bySlug).toEqual({ c: 1000, a: 2000, b: 3000 });
  });

  it('returns empty updates for a same-slot no-op drop', () => {
    const col = [makeItem('a', 'idea', 1000), makeItem('b', 'idea', 2000)];
    expect(computeReorderUpdates(col, col[0], 'idea', 0)).toEqual([]);
    expect(computeReorderUpdates(col, col[1], 'idea', 1)).toEqual([]);
  });

  it('supports cross-column insertion at an exact slot', () => {
    const col = [makeItem('a', 'review', 1000), makeItem('b', 'review', 3000)];
    const dragged = makeItem('x', 'idea', 5000);
    const updates = computeReorderUpdates(col, dragged, 'review', 1);
    expect(updates).toHaveLength(1);
    expect(updates[0].slug).toBe('x');
    expect(updates[0].status).toBe('review');
    expect(updates[0].position).toBe(2000);
  });
});
