import { describe, expect, it } from 'vitest';
import {
  buildFullDescription,
  buildUploadPackText,
  computeReadiness,
  countTagsChars,
  parseSrtCues,
  validateChapters,
} from '../readiness';
import { ContentItemMetaSchema, type ChannelMeta, type DiscoveredItem } from '../schemas';

const SAMPLE_CHANNEL: ChannelMeta = {
  slug: 'raat-ki-kahaniyan',
  name: 'Raat Ki Kahaniyan',
  handle: '@RaatKiKahaniyan',
  language: 'hi',
  role: 'owned',
  defaultDescriptionFooter: 'Subscribe for weekly animated stories!',
  defaultTags: ['hindi stories'],
  madeForKidsDefault: false,
  statsHistory: [],
};

const SAMPLE_ITEM: DiscoveredItem = {
  slug: 'ep001-chauthi-thali',
  channelSlug: 'raat-ki-kahaniyan',
  kind: 'video',
  folderPath: 'D:/Channels/channels/raat-ki-kahaniyan/videos/ep001-chauthi-thali',
  hasMetaJson: true,
  unresolvedNotes: 0,
  meta: {
    slug: 'ep001-chauthi-thali',
    channelSlug: 'raat-ki-kahaniyan',
    kind: 'video',
    title: 'Raat 12 Baje Chauthi Thali',
    status: 'ready',
    description: 'Hook line\n\n00:00 Intro\n00:45 Story Begins\n02:10 Ending Twist',
    tags: ['hindi story', 'mystery'],
    hashtags: ['#HindiStories'],
    pinnedComment: 'What do you think?',
    madeForKids: false,
    category: 'Entertainment',
    language: 'hi',
    scheduledFor: null,
    publishedUrl: null,
    position: null,
    archived: false,
  },
  assets: [
    { name: 'final.mp4', path: 'D:/final.mp4', kind: 'video', sizeBytes: 12000 },
    { name: 'thumb_a.png', path: 'D:/thumb_a.png', kind: 'thumbnail', sizeBytes: 5000 },
    { name: 'captions.srt', path: 'D:/captions.srt', kind: 'caption', sizeBytes: 300 },
    { name: 'script.md', path: 'D:/script.md', kind: 'script', sizeBytes: 400 },
  ],
  warnings: [],
};

describe('Zod v4 schemas', () => {
  it('enforces 100-char YouTube title cap & valid URL', () => {
    expect(ContentItemMetaSchema.safeParse({ ...SAMPLE_ITEM.meta, title: 'x'.repeat(101) }).success).toBe(false);
    expect(ContentItemMetaSchema.safeParse({ ...SAMPLE_ITEM.meta, publishedUrl: 'not-a-url' }).success).toBe(false);
    expect(ContentItemMetaSchema.safeParse({ ...SAMPLE_ITEM.meta, publishedUrl: 'https://youtu.be/abc123' }).success).toBe(true);
  });
});

describe('readiness & SEO helpers', () => {
  it('computes comma-joined tag character count', () => {
    expect(countTagsChars(['hindi', 'horror', 'story'])).toBe('hindi,horror,story'.length);
  });

  it('validates YouTube chapters strictly', () => {
    expect(validateChapters(SAMPLE_ITEM.meta.description).issues).toHaveLength(0);
    expect(validateChapters('00:10 Late Start\n00:30 Second\n01:00 Third').issues[0]).toContain('00:00');
    expect(validateChapters('00:00 One\n00:05 Too Close\n00:30 Three').issues.length).toBeGreaterThan(0);
  });

  it('parses SRT and VTT captions accurately', () => {
    const srt = '1\n00:00:00,000 --> 00:00:02,500\nHello world\n\n2\n00:00:03,000 --> 00:00:05,000\nSecond line\n';
    const cues = parseSrtCues(srt);
    expect(cues).toHaveLength(2);
    expect(cues[0].text).toBe('Hello world');
    expect(parseSrtCues('WEBVTT\n\n00:00.000 --> 00:01.500\nCaption VTT')).toHaveLength(1);
  });

  it('marks fully prepped video as 100% ready and flags missing assets', () => {
    expect(computeReadiness(SAMPLE_ITEM).every((c) => c.passed)).toBe(true);
    const broken = { ...SAMPLE_ITEM, unresolvedNotes: 2, assets: [], meta: { ...SAMPLE_ITEM.meta, madeForKids: null } };
    const failed = computeReadiness(broken).filter((c) => !c.passed).map((c) => c.id);
    expect(failed).toEqual(expect.arrayContaining(['video', 'thumbnail', 'captions', 'script', 'audience', 'notes']));
  });

  it('avoids duplicating channel footer and builds full upload pack', () => {
    const desc = buildFullDescription(SAMPLE_ITEM.meta.description, SAMPLE_CHANNEL);
    expect(desc).toContain(SAMPLE_CHANNEL.defaultDescriptionFooter);
    expect(buildFullDescription(desc, SAMPLE_CHANNEL).match(/Subscribe/g)?.length).toBe(1);
    const pack = buildUploadPackText(SAMPLE_ITEM, SAMPLE_CHANNEL);
    expect(pack).toContain('CHANNELDESK UPLOAD PACK');
    expect(pack).toContain('No, not made for kids');
    expect(pack).toContain('hindi story, mystery');
  });
});
