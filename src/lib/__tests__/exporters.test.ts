import { describe, expect, it } from 'vitest';
import { buildChannelExport, buildItemExport } from '../exporters';
import type { ChannelMeta, DiscoveredItem } from '../schemas';

const CH: ChannelMeta = {
  slug: 'raat-ki-kahaniyan',
  name: 'Raat Ki Kahaniyan',
  handle: '@RaatKiKahaniyan',
  language: 'hi',
  role: 'owned',
  defaultDescriptionFooter: 'Subscribe for weekly stories!',
  defaultTags: ['hindi story', 'mystery'],
  madeForKidsDefault: false,
  statsHistory: [],
};

const ITEM: DiscoveredItem = {
  slug: 'ep001-thali',
  channelSlug: 'raat-ki-kahaniyan',
  kind: 'video',
  folderPath: 'D:/demo/ep001-thali',
  hasMetaJson: true,
  unresolvedNotes: 1,
  assets: [],
  warnings: ['No Video', 'No Thumb'],
  meta: {
    slug: 'ep001-thali',
    channelSlug: 'raat-ki-kahaniyan',
    kind: 'video',
    title: 'रात 12 बजे… चौथी थाली',
    status: 'review',
    description: '=Formula test\n00:00 Hook',
    tags: ['horror', 'hindi'],
    hashtags: ['#HindiStories'],
    pinnedComment: 'Kaisa laga?',
    madeForKids: false,
    category: 'Entertainment',
    language: 'hi',
    scheduledFor: '2026-12-27',
    publishedUrl: null,
    position: 1000,
    archived: false,
  },
};

describe('exporters', () => {
  it('generates UTF-8 BOM CSV safe against formula injection and Hindi titles', () => {
    const out = buildChannelExport(CH, [ITEM], 'sheets-csv');
    expect(out.content.startsWith('\uFEFF')).toBe(true);
    expect(out.content).toContain('रात 12 बजे… चौथी थाली');
    const itemCsv = buildItemExport(ITEM, CH, 'sheets-csv');
    expect(itemCsv.content).toContain("'=Formula test");
  });

  it('generates Notion markdown with checklist & table', () => {
    const chMd = buildChannelExport(CH, [ITEM], 'notion-md');
    expect(chMd.content).toContain('# Raat Ki Kahaniyan');
    expect(chMd.content).toContain('| रात 12 बजे… चौथी थाली | video | Review |');
    const itemMd = buildItemExport(ITEM, CH, 'notion-md', { scriptText: 'Hello world' });
    expect(itemMd.content).toContain('## Upload Checklist');
    expect(itemMd.content).toContain('- [ ]');
    expect(itemMd.content).toContain('Hello world');
  });

  it('generates valid multi-tab Excel SpreadsheetML XML', () => {
    const xls = buildChannelExport(CH, [ITEM], 'excel-xls');
    expect(xls.fileName.endsWith('.xls')).toBe(true);
    expect(xls.content).toContain('ss:Name="Summary"');
    expect(xls.content).toContain('ss:Name="Videos"');
    expect(xls.content).toContain('ss:Name="Shorts"');
    expect(xls.content).toContain('ss:Name="Posts"');
  });

  it('escapes HTML safely in printable PDF view', () => {
    const evil = { ...ITEM, meta: { ...ITEM.meta, title: '<script>alert(1)</script>' } };
    const pdf = buildItemExport(evil, CH, 'pdf-print');
    expect(pdf.isPrintView).toBe(true);
    expect(pdf.content).not.toContain('<script>alert(1)</script>');
    expect(pdf.content).toContain('&lt;script&gt;');
  });
});
