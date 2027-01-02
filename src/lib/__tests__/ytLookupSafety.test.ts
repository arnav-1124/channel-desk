import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CACHE_TTL_MS,
  MAX_LIVE_YT_LOOKUPS_PER_HOUR,
  checkLookupRateLimit,
  extractVideoId,
  normalizeLookupTarget,
  readCachedLookup,
  readCachedLookupEntry,
  recordLiveLookup,
  writeCachedLookup,
} from '../ytLookupSafety';
import {
  persistCrossToolData,
  type MonetizationCheckReport,
  type PublicChannelData,
  type PublicVideoData,
} from '../ytLookupClient';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
}

describe('ytLookupSafety (persistent 1h cross-tool cache + 3/hr cap)', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const localStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
    });
  });

  it('normalizes video URL variants to the same cache key', () => {
    expect(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12s')).toBe('dQw4w9WgXcQ');
    expect(extractVideoId('https://youtu.be/dQw4w9WgXcQ?si=xyz')).toBe('dQw4w9WgXcQ');
    expect(extractVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(normalizeLookupTarget('video', 'https://youtu.be/dQw4w9WgXcQ')).toBe('vid:dQw4w9WgXcQ');
    expect(normalizeLookupTarget('video', 'dQw4w9WgXcQ')).toBe('vid:dQw4w9WgXcQ');
  });

  it('caches monetize results for 1 hour and expires after 60 minutes', () => {
    const t0 = 1_700_000_000_000;
    writeCachedLookup('monetize', '@SampleChannel', { verdict: 'ok' }, t0);
    expect(readCachedLookup<{ verdict: string }>('monetize', '@samplechannel', t0 + 10_000)?.verdict).toBe('ok');
    expect(readCachedLookup('monetize', '@samplechannel', t0 + CACHE_TTL_MS)).toBeNull();
  });

  it('blocks the 4th live YouTube lookup inside 1 hour and unlocks after expiry', () => {
    const t0 = 1_700_000_000_000;
    expect(MAX_LIVE_YT_LOOKUPS_PER_HOUR).toBe(3);
    recordLiveLookup(t0);
    recordLiveLookup(t0 + 60_000);
    expect(checkLookupRateLimit(t0 + 120_000).allowed).toBe(true);
    recordLiveLookup(t0 + 120_000);
    const blocked = checkLookupRateLimit(t0 + 180_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.waitMinutes).toBeGreaterThan(50);
    expect(checkLookupRateLimit(t0 + CACHE_TTL_MS + 1000).allowed).toBe(true);
  });

  it('cross-seeds channel lookup from monetization check and resolves @handle and UC ID aliases', () => {
    const t0 = 1_700_000_000_000;
    const report: MonetizationCheckReport = {
      targetType: 'channel',
      name: 'Demo Creator',
      channelName: 'Demo Creator',
      channelId: 'UC1234567890123456789012',
      subscriberText: '120K subscribers',
      verdict: 'Monetized (Memberships Active)',
      strongSignals: ['Join button'],
      weakSignals: [],
      videosChecked: [],
      honestWarning: 'Note',
    };
    persistCrossToolData('monetize', '@DemoCreator', report, t0);

    // Same monetization result accessible via UC ID immediately
    expect(
      readCachedLookup<MonetizationCheckReport>('monetize', 'UC1234567890123456789012', t0 + 5_000)?.verdict,
    ).toBe('Monetized (Memberships Active)');

    // Channel ID Finder can reuse the seeded channel data without a second network request
    const seeded = readCachedLookupEntry<PublicChannelData>('channel', '@democreator', t0 + 5_000);
    expect(seeded?.partial).toBe(true);
    expect(seeded?.data.channelId).toBe('UC1234567890123456789012');
    expect(seeded?.data.rssUrl).toContain('UC1234567890123456789012');
  });

  it('never downgrades a full channel record with a partial monetization cross-seed', () => {
    const t0 = 1_700_000_000_000;
    const fullChannel: PublicChannelData = {
      channelId: 'UC1234567890123456789012',
      name: 'Full Creator',
      vanityUrl: 'https://www.youtube.com/@FullCreator',
      description: 'Full description',
      keywords: ['editing', 'youtube'],
      avatarUrl: 'https://yt3.ggpht.com/avatar',
      subscriberText: '500K subscribers',
      videoCountText: '120 videos',
      rssUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC1234567890123456789012',
    };
    persistCrossToolData('channel', '@FullCreator', fullChannel, t0);

    const partialReport: MonetizationCheckReport = {
      targetType: 'channel',
      name: 'Full Creator',
      channelName: 'Full Creator',
      channelId: 'UC1234567890123456789012',
      subscriberText: '500K subscribers',
      verdict: 'Unconfirmed',
      strongSignals: [],
      weakSignals: [],
      videosChecked: [],
      honestWarning: 'Note',
    };
    persistCrossToolData('monetize', 'UC1234567890123456789012', partialReport, t0 + 5_000);

    const cached = readCachedLookupEntry<PublicChannelData>('channel', '@fullcreator', t0 + 10_000);
    expect(cached?.partial).toBe(false);
    expect(cached?.data.keywords).toEqual(['editing', 'youtube']);
    expect(cached?.data.avatarUrl).toBe('https://yt3.ggpht.com/avatar');
  });

  it('cross-seeds video monetization clues and reuses video cache across URL formats', () => {
    const t0 = 1_700_000_000_000;
    const video: PublicVideoData = {
      id: 'dQw4w9WgXcQ',
      title: 'Sample Video',
      channelName: 'Sample Channel',
      channelId: 'UC1234567890123456789012',
      viewCount: 1000,
      durationSeconds: 120,
      publishDate: '2026-10-01',
      category: 'Education',
      isFamilySafe: true,
      isLive: false,
      keywords: ['tag1'],
      description: 'desc',
      hashtags: ['#test'],
      monetizationSignal: { detected: true, confidence: 'low', evidence: ['yt_ad=1'] },
      thumbnails: [],
      rssUrl: null,
    };
    persistCrossToolData('video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', video, t0);

    expect(readCachedLookup<PublicVideoData>('video', 'https://youtu.be/dQw4w9WgXcQ', t0 + 1000)?.title).toBe(
      'Sample Video',
    );
    expect(
      readCachedLookupEntry<MonetizationCheckReport>('monetize', 'https://www.youtube.com/shorts/dQw4w9WgXcQ', t0 + 1000)
        ?.data.weakSignals,
    ).toEqual(['yt_ad=1']);
  });
});
