import { describe, expect, it } from 'vitest';
import { analyzeHashtagPurity, computeBenchmarkMetrics, computeLikeRatePct, computeTopKeywords } from '../insights';
import type { DiscoveredItem } from '../schemas';

function mockItem(slug: string, title: string, hashtags: string[], viewCount = 0, likeCount = 0): DiscoveredItem {
  return {
    slug,
    channelSlug: 'demo',
    kind: 'short',
    folderPath: `/demo/${slug}`,
    hasMetaJson: true,
    unresolvedNotes: 0,
    assets: [],
    warnings: [],
    meta: {
      slug,
      channelSlug: 'demo',
      kind: 'short',
      title,
      status: 'published',
      description: '',
      tags: [],
      hashtags,
      pinnedComment: '',
      madeForKids: false,
      category: 'Gaming',
      language: 'en',
      scheduledFor: '2026-12-20',
      publishedUrl: null,
      position: null,
      archived: false,
      viewCount,
      likeCount,
    },
  };
}

describe('insights', () => {
  it('flags mixed off-topic hashtags cleanly', () => {
    const clean = analyzeHashtagPurity([mockItem('a', 'Slide', ['#planetcoaster2', '#waterpark'])]);
    expect(clean.label).toBe('Clean');

    const confused = analyzeHashtagPurity([
      mockItem('b', 'Slide', ['#waterpark', '#bhajan', '#iphone', '#nobatidao']),
    ]);
    expect(confused.label).not.toBe('Clean');
    expect(confused.warning).toBeTruthy();
  });

  it('computes like rate percentage and top title keywords', () => {
    const items = [
      mockItem('a', 'Tallest waterslide drop ever', [], 10000, 60),
      mockItem('b', 'Impossible waterslide loop', [], 10000, 140),
    ];
    expect(computeLikeRatePct(items)).toBeCloseTo(1.0, 2);
    expect(computeTopKeywords(items)[0].word).toBe('waterslide');
  });

  it('computes side-by-side benchmark metrics for owned vs watchlist', () => {
    const metrics = computeBenchmarkMetrics([
      mockItem('a', 'Test video one', ['#waterpark'], 20000, 200),
      mockItem('b', 'Test video two', ['#waterpark'], 40000, 600),
    ]);
    expect(metrics.count).toBe(2);
    expect(metrics.avgViews).toBe(30000);
    expect(metrics.likeRatePct).toBeCloseTo((800 / 60000) * 100, 2);
    expect(metrics.purityScore).toBe(100);
  });
});
