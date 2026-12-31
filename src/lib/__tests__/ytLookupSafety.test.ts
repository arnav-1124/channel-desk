import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_LIVE_YT_LOOKUPS_PER_HOUR,
  checkLookupRateLimit,
  readCachedLookup,
  recordLiveLookup,
  writeCachedLookup,
} from '../ytLookupSafety';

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

describe('ytLookupSafety (1h cache + 3/hr cap)', () => {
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

  it('caches monetize results for 1 hour and expires after 60 minutes', () => {
    const t0 = 1_700_000_000_000;
    writeCachedLookup('monetize', '@SampleChannel', { verdict: 'ok' }, t0);
    expect(readCachedLookup<{ verdict: string }>('monetize', '@samplechannel', t0 + 10_000)?.verdict).toBe('ok');
    expect(readCachedLookup('monetize', '@samplechannel', t0 + 60 * 60 * 1000)).toBeNull();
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
    expect(checkLookupRateLimit(t0 + 60 * 60 * 1000 + 1000).allowed).toBe(true);
  });
});
