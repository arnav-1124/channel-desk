import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_ORIGIN, ROUTE_SEO, matchRouteSeo } from '../seo';
import { TOOL_CATALOG } from '../toolCatalog';

describe('seo metadata registry', () => {
  it('uses the live Vercel origin by default until a custom domain is set', () => {
    expect(DEFAULT_SITE_ORIGIN).toBe('https://channel-desk-two.vercel.app');
  });

  it('defines unique paths, titles, and non-empty descriptions for every core route', () => {
    const paths = new Set(ROUTE_SEO.map((r) => r.path));
    const titles = new Set(ROUTE_SEO.map((r) => r.title));
    expect(paths.size).toBe(ROUTE_SEO.length);
    expect(titles.size).toBe(ROUTE_SEO.length);
    expect(paths.has('/dashboard')).toBe(true);
    for (const r of ROUTE_SEO) {
      expect(r.title.length).toBeGreaterThanOrEqual(25);
      expect(r.description.length).toBeGreaterThanOrEqual(70);
      expect(r.keywords.length).toBeGreaterThan(0);
    }
  });

  it('gives every tool unique SEO metadata, keywords, how-to steps, and FAQs', () => {
    const titles = new Set(TOOL_CATALOG.map((t) => t.seoTitle));
    expect(titles.size).toBe(TOOL_CATALOG.length);
    for (const tool of TOOL_CATALOG) {
      expect(tool.seoTitle.length).toBeGreaterThanOrEqual(20);
      expect(tool.seoDescription.length).toBeGreaterThanOrEqual(60);
      expect(tool.keywords.length).toBeGreaterThan(0);
      expect(tool.howTo.length).toBeGreaterThan(0);
      expect(tool.faq.length).toBeGreaterThan(0);
      expect(matchRouteSeo(`/tools/${tool.slug}`).title).toBe(tool.seoTitle);
    }
  });

  it('matches routes cleanly with or without trailing slash and falls back safely', () => {
    expect(matchRouteSeo('/tools').path).toBe('/tools');
    expect(matchRouteSeo('/tools/').path).toBe('/tools');
    expect(matchRouteSeo('/nonexistent-route').path).toBe('/');
  });
});
