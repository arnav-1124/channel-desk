import { describe, expect, it } from 'vitest';
import { ROUTE_SEO, matchRouteSeo } from '../seo';

describe('seo metadata registry', () => {
  it('defines unique paths, titles, and non-empty descriptions for every route', () => {
    const paths = new Set(ROUTE_SEO.map((r) => r.path));
    const titles = new Set(ROUTE_SEO.map((r) => r.title));
    expect(paths.size).toBe(ROUTE_SEO.length);
    expect(titles.size).toBe(ROUTE_SEO.length);
    for (const r of ROUTE_SEO) {
      expect(r.title.length).toBeGreaterThanOrEqual(25);
      expect(r.description.length).toBeGreaterThanOrEqual(70);
      expect(r.keywords.length).toBeGreaterThan(0);
    }
  });

  it('matches routes cleanly with or without trailing slash and falls back safely', () => {
    expect(matchRouteSeo('/tools').path).toBe('/tools');
    expect(matchRouteSeo('/tools/').path).toBe('/tools');
    expect(matchRouteSeo('/nonexistent-route').path).toBe('/');
  });
});
