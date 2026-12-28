import { describe, expect, it } from 'vitest';
import { computeSnapshotDeltas, computeUploadCadence, findOutlierVideos, median } from '../researchInsights';
import type { DiscoveredItem } from '../schemas';

function makeItem(slug: string, channelSlug: string, views: number, date: string | null = '2026-12-20'): DiscoveredItem {
  return {
    slug,
    channelSlug,
    kind: 'video',
    folderPath: `/${channelSlug}/${slug}`,
    hasMetaJson: true,
    unresolvedNotes: 0,
    assets: [],
    warnings: [],
    meta: {
      slug,
      channelSlug,
      kind: 'video',
      title: `Video ${slug}`,
      status: 'published',
      description: '',
      tags: [],
      hashtags: [],
      pinnedComment: '',
      madeForKids: false,
      category: 'Tech',
      language: 'en',
      scheduledFor: date,
      publishedUrl: null,
      position: null,
      archived: false,
      viewCount: views,
      likeCount: 100,
    },
  };
}

describe('researchInsights', () => {
  it('computes median cleanly for odd and even arrays', () => {
    expect(median([10, 50, 20])).toBe(20);
    expect(median([10, 20, 30, 40])).toBe(25);
    expect(median([])).toBe(0);
  });

  it('flags outlier videos against channel median and ignores tiny channels', () => {
    const items = [
      makeItem('a1', 'alpha', 1000),
      makeItem('a2', 'alpha', 1200),
      makeItem('a3', 'alpha', 1100),
      makeItem('a4', 'alpha', 6600), // 5.7x median (1150) -> Breakout
      makeItem('a5', 'alpha', 3800), // 3.3x median -> Strong
      makeItem('b1', 'tiny', 100),
      makeItem('b2', 'tiny', 50000), // only 2 videos -> ignored
    ];
    const out = findOutlierVideos(items, 2.0);
    expect(out.map((o) => o.item.slug)).toEqual(['a4', 'a5']);
    expect(out[0].tier).toBe('Breakout');
    expect(out[1].tier).toBe('Strong');
  });

  it('calculates subscriber deltas and daily growth across snapshots', () => {
    const report = computeSnapshotDeltas([
      { date: '2026-12-10', subscriberCount: 1000, subscriberText: '1K', itemsCount: 10 },
      { date: '2026-12-20', subscriberCount: 1200, subscriberText: '1.2K', itemsCount: 13 },
    ]);
    expect(report.totalSubDelta).toBe(200);
    expect(report.totalItemsDelta).toBe(3);
    expect(report.daysSpan).toBe(10);
    expect(report.subsPerDay).toBeCloseTo(20, 2);
    expect(report.series[1].subDelta).toBe(200);
  });

  it('calculates upload cadence and days since latest upload', () => {
    const nowMs = Date.parse('2026-12-28');
    const cadence = computeUploadCadence([
      makeItem('v1', 'c', 100, '2026-12-01'),
      makeItem('v2', 'c', 200, '2026-12-08'),
      makeItem('v3', 'c', 300, '2026-12-15'),
      makeItem('v4', 'c', 400, '2026-12-22'),
    ], nowMs);
    expect(cadence.datedCount).toBe(4);
    expect(cadence.latestDate).toBe('2026-12-22');
    expect(cadence.daysSinceLatest).toBe(6);
    expect(cadence.uploadsPerWeek).toBeCloseTo(1.3, 1);
  });
});
