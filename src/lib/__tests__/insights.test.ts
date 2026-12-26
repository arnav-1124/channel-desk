import { describe, expect, it } from 'vitest';
import { analyzeHashtagPurity, computeLikeRatePct, computeTopKeywords } from '../insights';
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
});
